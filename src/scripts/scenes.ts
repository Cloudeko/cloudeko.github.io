// The simulations of the services on the homepage. They run in the browser, and follow the rules that the
// documentation of each service states.
type Scene = (root: HTMLElement) => void;

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Makes an element. Text is always set as text, because some of it comes from the visitor. */
function element(tag: string, className: string, ...children: (Node | string)[]) {
  const created = document.createElement(tag);
  created.className = className;
  created.append(...children);
  return created;
}

const isVisible = (root: HTMLElement) => root.offsetParent !== null && !document.hidden;

const backend: Scene = (root) => {
  type Row = Record<string, string | boolean>;
  const answer = root.querySelector<HTMLElement>('.answer')!;
  const add = root.querySelector<HTMLButtonElement>('header .press')!;
  const titles = ['Update the prices', 'Order new chairs', 'Call the printer', 'Fix the login page', 'Refund order 1042', 'Write release notes'];
  const people: Record<string, { name: string; signIn: string }> = {
    anne: { name: 'Anne', signIn: 'with a password' },
    ben: { name: 'Ben', signIn: 'with a passkey' },
    eva: { name: 'Eva', signIn: 'at an identity provider' },
  };
  const sessions = new Set(['anne']);
  const tables: Record<string, { columns: string[]; rows: Row[] }> = {
    tasks: {
      columns: ['title', 'done', 'owner'],
      rows: [
        { title: 'Fix the login page', done: true, owner: 'anne' },
        { title: 'Refund order 1042', done: false, owner: 'ben' },
        { title: 'Write release notes', done: false, owner: 'anne' },
      ],
    },
    users: {
      columns: ['username', 'phone'],
      rows: [
        { username: 'anne', phone: '601 118 204' },
        { username: 'ben', phone: '733 540 917' },
        { username: 'eva', phone: '608 265 330' },
      ],
    },
  };
  let nextTitle = 0;
  let nextOwner = 0;

  const sessionButton = (username: string) => {
    const button = element('button', 'press', sessions.has(username) ? 'Sign out' : 'Sign in');
    button.addEventListener('click', () => {
      const { name, signIn } = people[username];
      if (sessions.delete(username)) {
        button.textContent = 'Sign in';
        answer.textContent = `${name} signed out, and the session ended.`;
      } else {
        sessions.add(username);
        button.textContent = 'Sign out';
        answer.textContent = `${name} signed in ${signIn}.`;
      }
    });
    return button;
  };
  const cell = (row: Row, column: string) => {
    const value = row[column];
    const created = element('td', '', typeof value === 'string' ? value : '–');
    created.dataset.field = column;
    if (typeof value === 'boolean') {
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = value;
      box.ariaLabel = `${row.title ?? 'Task'}: ${column}`;
      box.addEventListener('change', () => {
        row[column] = box.checked;
        answer.textContent = 'Your app changed the task.';
      });
      created.replaceChildren(box);
    }
    return created;
  };
  const show = (name: string, changed = '') => {
    const { columns, rows } = tables[name];
    const sheet = root.querySelector(`[data-table=${name}]`)!;
    const body = rows.slice(0, 3).map((row) => element('tr', '', ...columns.map((column) => cell(row, column))));
    const head = element('tr', '', ...columns.map((column) => element('th', '', column)));
    if (name === 'users') {
      head.append(element('th', ''));
      body.forEach((line, index) => line.append(element('td', '', sessionButton(String(rows[index].username)))));
    }
    sheet.querySelector('thead')!.replaceChildren(head);
    sheet.querySelector('tbody')!.replaceChildren(...body);
    if (still || !changed) return;
    const fresh = changed === 'row' ? [body[0]] : sheet.querySelectorAll(`[data-field=${changed}]`);
    fresh.forEach((part) => part.animate([{ background: '#dcebc0' }, { background: 'transparent' }], 1400));
  };

  add.addEventListener('click', () => {
    const { columns, rows } = tables.tasks;
    const owner = [...sessions][nextOwner++ % sessions.size];
    const task: Row = { title: titles[nextTitle++ % titles.length], done: false, ...(owner && { owner }) };
    rows.unshift(Object.fromEntries(Object.entries(task).filter(([column]) => columns.includes(column))));
    show('tasks', 'row');
    answer.textContent = owner ? `Your app saved a task for ${people[owner].name}.` : 'Your app saved a task.';
  });

  // Each line of the code that adds a field gets a checkbox, which takes the field out of the collection.
  let name = '';
  const fields = new Map<string, HTMLInputElement>();
  root.querySelectorAll<HTMLElement>('.definition .line').forEach((line) => {
    name = line.textContent!.match(/Collection\("(\w+)"/)?.[1] ?? name;
    const field = line.textContent!.match(/Field\("(\w+)"/)?.[1];
    if (!field) return;
    const table = name;
    const order = [...tables[table].columns];
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = true;
    box.addEventListener('change', () => {
      const { columns, rows } = tables[table];
      tables[table].columns = order.filter((column) => (column === field ? box.checked : columns.includes(column)));
      if (!box.checked) rows.forEach((row) => delete row[field]);
      // One field always stays, so that there is a table to look at.
      const [first, ...others] = tables.tasks.columns;
      fields.forEach((other, column) => { other.disabled = !others.length && column === first; });
      show(table, box.checked ? field : '');
      answer.textContent = box.checked
        ? `Backend added the column '${field}'. The existing records have no value in it.`
        : `Backend deleted the column '${field}' and its values.`;
    });
    fields.set(field, box);
    line.append(element('label', '', box, ...line.childNodes));
  });

  show('tasks');
  show('users');
  if (still) return;
  // The app is in use until the visitor does something.
  const signIn = (index: number) => root.querySelectorAll<HTMLElement>('[data-table=users] .press')[index].click();
  const steps = [
    () => add.click(),
    () => signIn(1),
    () => add.click(),
    () => fields.get('owner')!.click(),
    () => add.click(),
    () => fields.get('owner')!.click(),
    () => signIn(2),
    () => add.click(),
    () => add.click(),
  ];
  let step = 0;
  const use = setInterval(() => isVisible(root) && steps[step++ % steps.length](), 2800);
  root.addEventListener('pointerdown', () => clearInterval(use), { once: true });
  root.addEventListener('keydown', () => clearInterval(use), { once: true });
};

const supervisor: Scene = (root) => {
  const journal = root.querySelector<HTMLElement>('.journal')!;
  let nextPid = 4127;
  const log = (service: string, text: string, kind = '') => {
    const time = new Date().toLocaleTimeString('en-GB');
    journal.append(element('p', kind, element('time', '', time), element('b', '', service), text));
    while (journal.children.length > 6) journal.firstElementChild!.remove();
  };
  const services = [...root.querySelectorAll<HTMLElement>('[data-service]')].map((row) => {
    const name = row.dataset.service!;
    const field = (key: string) => row.querySelector<HTMLElement>(`[data-field=${key}]`)!;
    const button = row.querySelector('button')!;
    let delay = 1;
    let restarts = 0;
    let started = 0;
    const start = () => {
      started = Date.now();
      row.dataset.state = 'running';
      field('state').textContent = 'Running';
      field('pid').textContent = String(nextPid++);
      button.disabled = false;
      log(name, 'started', 'good');
    };
    const kill = async () => {
      if (Date.now() - started > 60_000) delay = 1;
      button.disabled = true;
      row.dataset.state = 'exited';
      field('pid').textContent = '';
      log(name, 'exited with code 137', 'bad');
      for (let left = delay; left > 0; left--) {
        field('state').textContent = `Starts in ${left} s`;
        await wait(1000);
      }
      delay = Math.min(delay * 2, 60);
      field('restarts').textContent = String(++restarts);
      start();
    };
    button.addEventListener('click', kill);
    return { start, kill };
  });
  services.forEach((service, index) => setTimeout(service.start, still ? 0 : 250 * index));
};

const pubsub: Scene = (root) => {
  const stacked = matchMedia('(max-width: 44rem)');
  const wires = root.querySelector<SVGSVGElement>('.wires')!;
  const source = root.querySelector<HTMLElement>('.publisher')!;
  const topic = root.querySelector<HTMLElement>('.topic')!;
  const path = (from: HTMLElement, to: HTMLElement) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    wires.append(line);
    const place = () => {
      const base = wires.getBoundingClientRect();
      const start = from.getBoundingClientRect();
      const end = to.getBoundingClientRect();
      if (!base.width) return;
      const sideBySide = !stacked.matches;
      const [x1, y1, x2, y2] = sideBySide
        ? [start.right, start.top + start.height / 2, end.left, end.top + end.height / 2]
        : [start.left + start.width / 2, start.bottom, end.left + end.width / 2, end.top];
      const [ax, ay, bx, by] = [x1 - base.left, y1 - base.top, x2 - base.left, y2 - base.top];
      const middle = sideBySide ? (ax + bx) / 2 : (ay + by) / 2;
      line.setAttribute('d', sideBySide
        ? `M${ax} ${ay}C${middle} ${ay} ${middle} ${by} ${bx} ${by}`
        : `M${ax} ${ay}C${ax} ${middle} ${bx} ${middle} ${bx} ${by}`);
    };
    new ResizeObserver(place).observe(wires);
    return line;
  };
  const travel = async (line: SVGPathElement) => {
    if (still || !line.getAttribute('d')) return;
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', '5');
    wires.append(dot);
    const length = line.getTotalLength();
    await new Promise<void>((resolve) => {
      let begin = 0;
      const move = (now: number) => {
        begin ||= now;
        const part = Math.min((now - begin) / 650, 1);
        const point = line.getPointAtLength(length * (part < 0.5 ? 2 * part * part : 1 - (2 - 2 * part) ** 2 / 2));
        dot.setAttribute('cx', String(point.x));
        dot.setAttribute('cy', String(point.y));
        if (part < 1) requestAnimationFrame(move);
        else resolve();
      };
      requestAnimationFrame(move);
    });
    dot.remove();
  };
  const flash = (target: HTMLElement) => {
    if (!still) target.animate([{ boxShadow: '0 0 0 2px rgb(255 255 255 / 0.8)' }, { boxShadow: '0 0 0 12px rgb(255 255 255 / 0)' }], 600);
  };
  const toTopic = path(source, topic);
  const subscriptions = [...root.querySelectorAll<HTMLElement>('.subscription')].map((card) => {
    const line = path(topic, card);
    const toggle = card.querySelector<HTMLInputElement>('input')!;
    let waiting = 0;
    let delivered = 0;
    let sending = false;
    const show = () => {
      card.querySelector('.delivered')!.textContent = String(delivered);
      card.querySelector('.waiting')!.textContent = String(waiting);
      card.classList.toggle('behind', waiting > 0 && !toggle.checked);
      line.classList.toggle('closed', !toggle.checked);
    };
    const send = async () => {
      if (sending) return;
      sending = true;
      while (waiting > 0 && toggle.checked) {
        waiting--;
        show();
        await travel(line);
        delivered++;
        flash(card);
        show();
      }
      sending = false;
    };
    toggle.addEventListener('change', () => {
      show();
      send();
    });
    return () => {
      waiting++;
      show();
      send();
    };
  });
  const publish = async () => {
    await travel(toTopic);
    flash(topic);
    subscriptions.forEach((receive) => receive());
  };
  root.querySelector('.publish')!.addEventListener('click', publish);
  if (!still) setInterval(() => isVisible(root) && publish(), 2600);
};

const state: Scene = (root) => {
  const form = root.querySelector('form')!;
  const list = root.querySelector<HTMLElement>('.entries')!;
  const answer = root.querySelector<HTMLElement>('.answer')!;
  const entries = new Map<string, { value: string; etag: number }>();
  let etag = 0;
  let prefix = '';
  const say = (text: string, failed = false) => {
    answer.textContent = text;
    answer.classList.toggle('failed', failed);
  };
  const show = (changed?: string) => {
    const keys = [...entries.keys()].filter((key) => key.startsWith(prefix)).sort();
    list.replaceChildren(...keys.map((key) => {
      const { value, etag: version } = entries.get(key)!;
      const remove = element('button', '', 'Delete') as HTMLButtonElement;
      remove.type = 'button';
      remove.ariaLabel = `Delete ${key}`;
      remove.addEventListener('click', () => {
        entries.delete(key);
        say(`Deleted ${key}`);
        show();
      });
      return element('li', key === changed ? 'changed' : '', element('b', '', key), element('code', '', value), element('span', '', `etag ${version}`), remove);
    }));
    if (!keys.length) list.append(element('li', 'empty', `No entries under "${prefix}"`));
  };
  const set = (key: string, value: string) => entries.set(key, { value, etag: ++etag });
  set('anne/7', '{"cart":[42]}');
  set('anne/8', '{"cart":[]}');
  set('ben/3', '{"cart":[7,9]}');
  show();
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const key = String(data.get('key')).trim();
    if (!key || key.split('/').some((segment) => !segment)) return say(`A key is non-empty segments split by "/".`, true);
    let value;
    try {
      value = JSON.stringify(JSON.parse(String(data.get('value'))));
    } catch {
      return say('The value is not JSON.', true);
    }
    if (data.has('absent') && entries.has(key)) return say(`ABORTED: The condition on key '${key}' does not hold.`, true);
    set(key, value);
    if (!key.startsWith(prefix)) root.querySelector<HTMLInputElement>('input[name=prefix][value=""]')!.click();
    say(`Wrote ${key}`);
    show(key);
  });
  root.querySelectorAll<HTMLInputElement>('input[name=prefix]').forEach((choice) =>
    choice.addEventListener('change', () => {
      prefix = choice.value;
      show();
    }));
};

const kms: Scene = (root) => {
  const input = root.querySelector('input')!;
  const field = (name: string) => root.querySelector<HTMLElement>(`[data-field=${name}]`)!;
  const hex = (bytes: Uint8Array) => [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const random = (length: number) => crypto.getRandomValues(new Uint8Array(length));
  const importKey = (bytes: Uint8Array<ArrayBuffer>) => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt']);
  const encrypt = async (key: CryptoKey, plaintext: Uint8Array<ArrayBuffer>) => {
    const iv = random(12);
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext));
    return new Uint8Array([...iv, ...ciphertext]);
  };
  const serviceKey = importKey(random(32));
  const keyId = [1, ...random(4)];
  let dataKey = random(32);
  let version = 0;
  const encryptText = async () => {
    const current = ++version;
    const ciphertext = await encrypt(await importKey(dataKey), new TextEncoder().encode(input.value));
    if (current === version) field('data').textContent = hex(ciphertext);
  };
  const wrap = async () => {
    field('key').textContent = hex(dataKey);
    const wrapped = new Uint8Array([...keyId, ...(await encrypt(await serviceKey, dataKey))]);
    field('wrapped').textContent = hex(wrapped);
    field('wrapped-size').textContent = `${wrapped.length} bytes`;
    if (!still) root.querySelectorAll('.link').forEach((link) => {
      link.classList.remove('active');
      void (link as HTMLElement).offsetWidth;
      link.classList.add('active');
    });
  };
  input.addEventListener('input', encryptText);
  root.querySelector('button')!.addEventListener('click', () => {
    dataKey = random(32);
    wrap();
    encryptText();
  });
  wrap();
  encryptText();
};

const artifacts: Scene = (root) => {
  const button = root.querySelector('button')!;
  const mirrors = [...root.querySelectorAll<HTMLElement>('.mirrors li')];
  const [first, second] = [...root.querySelectorAll<HTMLElement>('.track i')];
  const steps = [...root.querySelectorAll<HTMLElement>('.steps li')];
  const message = root.querySelector<HTMLElement>('.message')!;
  const total = 187.4;
  let stored = false;
  const mark = (item: HTMLElement, status: string, text: string) => {
    item.dataset.status = status;
    item.querySelector('span')!.textContent = text;
  };
  const receive = async (bar: HTMLElement, from: number, to: number) => {
    const count = still ? 1 : 32;
    for (let index = 1; index <= count; index++) {
      const now = from + ((to - from) * index) / count;
      bar.style.width = `${now - from}%`;
      message.textContent = `${((total * now) / 100).toFixed(1)} of ${total} MiB`;
      await wait(still ? 0 : 45);
    }
  };
  const start = async () => {
    button.disabled = true;
    if (stored) {
      message.textContent = 'Succeeded at once. The store has this checksum, so there was no request.';
      root.querySelector('.stored')!.animate([{ scale: 1 }, { scale: 1.03 }, { scale: 1 }], still ? 0 : 350);
      button.disabled = false;
      return;
    }
    mark(mirrors[0], 'active', 'Receiving');
    await receive(first, 0, 38);
    mark(mirrors[0], 'failed', 'Connection dropped');
    await wait(500);
    mark(mirrors[1], 'active', 'Resumes at 38%');
    await receive(second, 38, 100);
    mark(mirrors[1], 'done', 'Complete');
    for (const step of steps) {
      step.dataset.status = 'active';
      await wait(still ? 0 : 520);
      step.dataset.status = 'done';
    }
    stored = true;
    root.classList.add('has-artifact');
    message.textContent = 'Succeeded';
    button.textContent = 'Start it again';
    button.disabled = false;
  };
  button.addEventListener('click', start);
};

export const scenes: Record<string, Scene> = { backend, supervisor, pubsub, state, kms, artifacts };
