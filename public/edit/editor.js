'use strict';

const byId = id => document.getElementById(id);
const section = byId('section');
const entry = byId('entry');
const fields = byId('fields');
const message = byId('message');
const access = byId('access');
const collections = {
  posts: ['Writing', ['title', 'date', 'summary', 'category', 'topics', 'venue', 'cover', 'coverCaption', 'toc']],
  research: ['Research', ['title', 'date', 'summary', 'status', 'resources']],
  publications: ['Publications', ['title', 'date', 'summary', 'status', 'resources', 'bibtex']]
};
const sections = {
  profile: 'Home and contact',
  teaching: 'Teaching',
  ...Object.fromEntries(Object.entries(collections).map(([key, [label]]) => [key, label])),
  media: 'Photos and PDFs'
};
const labels = {
  cover: 'Cover photo', coverCaption: 'Cover caption', date: 'Date', summary: 'Short description',
  toc: 'Show table of contents', topics: 'Tags, separated by commas', body: 'Text',
  intro: 'Homepage introduction', department: 'Department', role: 'Academic role',
  email: 'Public email', links: 'Academic links', bibtex: 'BibTeX citation', cv: 'Show CV download',
  updates: 'Homepage updates, one per line as date | text', resources: 'Links, one per line as label | URL'
};
const defaults = {
  portrait: 'Profile portrait', cods: 'CODS cover', poster: 'YRS presentation photo',
  biology: 'AI for Biology session', banquet: 'Banquet', friends: 'Conference friends',
  adalaj: 'Adalaj Stepwell', 'public/cv.pdf': 'CV PDF', 'public/yrs.pdf': 'Symposium poster PDF',
  'public/share.png': 'Default social preview image'
};

let repository, token, branch, snapshot, paths, site, record, isNew = false, busy = false;

function report(text) {
  message.textContent = text;
}

async function api(path, options = {}) {
  const response = await fetch('https://api.github.com/repos/' + repository + path, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      ...(options.body ? {'Content-Type': 'application/json'} : {}),
      ...options.headers
    }
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw Error(detail.message || 'GitHub returned ' + response.status);
  }
  return response;
}

const send = (path, method, payload) => api(path, {method, body: JSON.stringify(payload)}).then(result => result.json());
const read = path => api('/contents/' + path + '?ref=' + snapshot.sha, {
  headers: {Accept: 'application/vnd.github.raw+json'}
}).then(result => result.text());

async function refresh() {
  const latest = await (await api('/branches/' + encodeURIComponent(branch))).json();
  snapshot = latest.commit;
  const tree = await (await api('/git/trees/' + snapshot.commit.tree.sha + '?recursive=1')).json();
  if (tree.truncated) throw Error('This repository is too large for the editor.');
  paths = tree.tree.filter(item => item.type === 'blob').map(item => item.path);
  site = JSON.parse(await read('profile.json'));
}

byId('connect').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const candidate = new FormData(form);
  repository = candidate.get('repo').trim();
  token = candidate.get('token').trim();
  form.elements.token.value = '';
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    const repo = await (await api('')).json();
    if (repo.permissions && !repo.permissions.push) throw Error('This account needs write access to the repository.');
    branch = repo.default_branch;
    await refresh();
    byId('runs').href = repo.html_url + '/actions/workflows/pages.yml';
    setOptions(section, Object.entries(sections));
    byId('workbench').hidden = false;
    access.open = false;
    await selectSection();
    report('Connected to ' + repo.full_name + '.');
  } catch (error) {
    byId('workbench').hidden = true;
    token = '';
    report(error.message);
  } finally {
    button.disabled = false;
  }
};

function setOptions(select, items) {
  select.replaceChildren(...items.map(([value, label]) => new Option(label, value)));
}

function photoKey(path) {
  return path.match(/^photos\/([a-z0-9-]+)\.(jpg|jpeg|png|webp)$/i)?.[1];
}

function slugLabel(path) {
  return path.split('/').pop().replace(/\.md$/, '').replaceAll('-', ' ');
}

async function selectSection(preferred) {
  const kind = section.value;
  let items;
  if (kind === 'media') {
    items = Object.entries(defaults);
    const keys = new Set(paths.map(photoKey).filter(Boolean));
    for (const key of keys) if (!defaults[key]) items.push([key, key.replaceAll('-', ' ')]);
    items.push(['new', 'Add a photo']);
  } else if (collections[kind]) {
    items = paths.filter(path => path.startsWith('content/' + kind + '/') && path.endsWith('.md'))
      .map(path => [path, slugLabel(path)]);
  } else {
    items = [[kind, sections[kind]]];
  }
  setOptions(entry, items);
  if (preferred && [...entry.options].some(option => option.value === preferred)) entry.value = preferred;
  await showEntry(!entry.value);
}

function field(name, value, type = 'text', label = labels[name] || name[0].toUpperCase() + name.slice(1)) {
  const wrapper = document.createElement('label');
  wrapper.textContent = label;
  const input = document.createElement(type === 'textarea' ? 'textarea' : 'input');
  if (type !== 'textarea') input.type = type;
  input.name = name;
  if (type === 'checkbox') input.checked = value;
  else if (type !== 'file') input.value = value ?? '';
  wrapper.append(input);
  fields.append(wrapper);
  return input;
}

function rows(value = {}) {
  return Object.entries(value).map(([label, url]) => label + ' | ' + url).join('\n');
}

function markdownToolbar(body) {
  const toolbar = document.createElement('div');
  toolbar.className = 'controls';
  const actions = {
    'Heading': () => '## ' + (selection() || 'Heading'),
    'Bold': () => '**' + (selection() || 'text') + '**',
    'Italic': () => '*' + (selection() || 'text') + '*',
    'Link': () => {
      const url = prompt('Link address');
      return url ? '[' + (selection() || 'Link text') + '](' + url + ')' : '';
    },
    'Insert photo': () => {
      const keys = [...new Set([...Object.keys(defaults).filter(key => !key.includes('/')), ...paths.map(photoKey).filter(Boolean)])];
      const key = prompt('Photo name from Photos and PDFs\n' + keys.join(', '));
      if (!key || !/^[a-z0-9-]+$/.test(key)) return '';
      const caption = (prompt('Photo caption') || '').replaceAll(']', '\\]');
      return '\n\n![' + caption + '](photo:' + key + ')\n\n';
    }
  };
  const selection = () => body.value.slice(body.selectionStart, body.selectionEnd);
  for (const [label, action] of Object.entries(actions)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => {
      const insert = action();
      if (insert) body.setRangeText(insert, body.selectionStart, body.selectionEnd, 'select');
      body.focus();
    };
    toolbar.append(button);
  }
  body.parentElement.before(toolbar);
}

async function showEntry(create = false) {
  const kind = section.value;
  const path = entry.value;
  const save = document.querySelector('button[form=fields]');
  save.disabled = true;
  isNew = create;
  fields.replaceChildren();
  byId('add').hidden = !collections[kind];
  byId('remove').hidden = create || !collections[kind];
  try {
    if (kind === 'profile') {
      record = site;
      for (const name of ['name', 'role', 'affiliation', 'department', 'location', 'email']) field(name, site[name]);
      field('intro', site.intro, 'textarea');
      field('links', rows(site.links), 'textarea', 'Academic links, one per line as label | URL');
      field('updates', (site.updates || []).map(update => update.date + ' | ' + update.text).join('\n'), 'textarea');
      field('cv', site.cv, 'checkbox');
      return;
    }
    if (kind === 'media') {
      if (path === 'new') field('key', '', 'text', 'Photo name, such as lab-group').required = true;
      const input = field('file', '', 'file', defaults[path] || 'Upload photo');
      input.required = true;
      input.accept = path.endsWith('.pdf') ? 'application/pdf' : path.endsWith('.png') ? 'image/png' : 'image/jpeg,image/png,image/webp';
      return;
    }
    const text = create ? '' : await read(kind === 'teaching' ? 'content/teaching.md' : path);
    if (section.value !== kind || entry.value !== path) return;
    const parts = text.match(/^---\r?\n([\s\S]*?)\n---\r?\n([\s\S]*)$/);
    record = parts ? jsyaml.load(parts[1], {schema: jsyaml.JSON_SCHEMA}) : {};
    if (create) {
      field('slug', '', 'text', 'Page address, such as conference-notes').pattern = '[a-z0-9]+(?:-[a-z0-9]+)*';
      fields.elements.slug.required = true;
    }
    for (const name of collections[kind]?.[1] || ['title']) {
      const value = record[name] ?? (name === 'date' ? new Date().toISOString().slice(0, 10) : '');
      if (name === 'toc') field(name, value, 'checkbox');
      else if (name === 'topics') field(name, (record.topics || []).join(', '));
      else if (name === 'resources') field(name, rows(value || {}), 'textarea');
      else if (name === 'bibtex') field(name, value, 'textarea');
      else field(name, value, name === 'date' ? 'date' : 'text').required = ['title', 'date'].includes(name);
    }
    markdownToolbar(field('body', parts ? parts[2].trim() : text.trim(), 'textarea'));
  } catch (error) {
    fields.replaceChildren();
    report('Could not open this entry. ' + error.message);
  } finally {
    save.disabled = !fields.children.length;
  }
}

section.onchange = () => selectSection();
entry.onchange = () => showEntry();
byId('add').onclick = () => showEntry(true);

function pairs(text) {
  return text.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const separator = line.indexOf('|');
    if (separator < 1) throw Error('Separate each label and value with |.');
    return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
  });
}

function links(text) {
  const entries = pairs(text);
  for (const [label, url] of entries) {
    if (!/^https?:\/\//i.test(url)) throw Error('Use an https:// or http:// address for ' + label + '.');
  }
  return Object.fromEntries(entries);
}

function newFile(path, content) {
  return {path, mode: '100644', type: 'blob', content};
}

async function uploads(value, selection) {
  const file = value.get('file');
  if (file.size > 15 * 1024 * 1024) throw Error('Choose a file smaller than 15 MB.');
  let path = selection;
  let replaced;
  if (!selection.startsWith('public/')) {
    const key = selection === 'new' ? value.get('key').trim() : selection;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) throw Error('Use lowercase letters, numbers and dashes for photo names.');
    const extension = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[file.type];
    if (!extension) throw Error('Choose a JPEG, PNG or WebP photo.');
    replaced = paths.find(name => photoKey(name) === key);
    if (selection === 'new' && replaced) throw Error('A photo with this name already exists. Select it to replace it.');
    path = 'photos/' + key + '.' + extension;
  }
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const blob = await send('/git/blobs', 'POST', {content: data, encoding: 'base64'});
  const changes = [{path, mode: '100644', type: 'blob', sha: blob.sha}];
  if (replaced && replaced !== path) changes.push({path: replaced, sha: null});
  return changes;
}

async function commit(changes, description) {
  const latest = await (await api('/branches/' + encodeURIComponent(branch))).json();
  if (latest.commit.sha !== snapshot.sha) throw Error('The website changed since you opened the editor. Copy any unsaved text, reload and reconnect before saving.');
  const tree = await send('/git/trees', 'POST', {base_tree: snapshot.commit.tree.sha, tree: changes});
  if (tree.sha === snapshot.commit.tree.sha) return false;
  const revision = await send('/git/commits', 'POST', {message: description, tree: tree.sha, parents: [snapshot.sha]});
  await send('/git/refs/heads/' + encodeURIComponent(branch), 'PATCH', {sha: revision.sha, force: false});
  return true;
}

async function publish(makeChanges) {
  if (busy) return;
  busy = true;
  const workbench = byId('workbench');
  workbench.inert = true;
  access.inert = true;
  report('Saving to GitHub…');
  try {
    const {changes, target, description} = await makeChanges();
    const changed = await commit(changes, description);
    report(changed ? 'Saved to GitHub. Check Deployment activity for the live update.' : 'This entry already matches the saved version.');
    await refresh();
    await selectSection(target);
  } catch (error) {
    report(error.message);
  } finally {
    busy = false;
    workbench.inert = false;
    access.inert = false;
  }
}

fields.onsubmit = event => {
  event.preventDefault();
  const kind = section.value, active = entry.value, form = new FormData(fields);
  publish(async () => {
    if (kind === 'media') return {changes: await uploads(form, active), target: form.get('key') || active, description: 'Update website media'};
    if (kind === 'profile') {
      const data = {...site};
      for (const key of ['name','role','affiliation','department','location','email','intro']) data[key] = form.get(key).trim();
      if (!data.name) throw Error('Enter a display name.');
      data.links = links(form.get('links'));
      data.updates = pairs(form.get('updates')).map(([date, text]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date))) throw Error('Use YYYY-MM-DD for update dates.');
        return {date, text};
      });
      data.cv = form.has('cv');
      return {changes:[newFile('profile.json', JSON.stringify(data, null, 2) + '\n')], target:active, description:'Update website profile'};
    }
    const path = kind === 'teaching' ? 'content/teaching.md' : isNew ? 'content/' + kind + '/' + form.get('slug') + '.md' : active;
    if (isNew && paths.includes(path)) throw Error('This page address is already in use.');
    const data = {...record};
    for (const name of collections[kind]?.[1] || ['title']) {
      if (name === 'toc') data[name] = form.has(name);
      else if (name === 'topics') data[name] = form.get(name).split(',').map(tag => tag.trim()).filter(Boolean);
      else if (name === 'resources') data[name] = links(form.get(name));
      else if (form.get(name).trim()) data[name] = form.get(name).trim();
      else delete data[name];
    }
    if (data.cover && !/^[a-z0-9-]+$/.test(data.cover)) throw Error('Use the cover photo name shown in Photos and PDFs.');
    const content = '---\n' + jsyaml.dump(data, {lineWidth: -1}) + '---\n\n' + form.get('body').trim() + '\n';
    return {changes:[newFile(path, content)], target:path, description:'Update ' + data.title};
  });
};

byId('remove').onclick = () => {
  const path = entry.value;
  if (!confirm('Remove this entry from the public website?')) return;
  publish(async () => ({changes:[{path, sha:null}], description:'Remove ' + slugLabel(path)}));
};
