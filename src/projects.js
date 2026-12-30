/** The projects of the site, by group, in the order the sidebar and the homepage show them. */
export const groups = [
  {
    label: 'Services',
    projects: [
      { slug: 'backend', repo: 'cloudeko-backend', name: 'Backend', summary: 'Stores the data and accounts of your app, and signs people in.' },
      { slug: 'supervisor', repo: 'cloudeko-supervisor', name: 'Supervisor', summary: 'Starts processes, restarts them, and keeps their output.' },
      { slug: 'artifacts', repo: 'cloudeko-artifacts', name: 'Artifacts', summary: 'Downloads files, checks them, and keeps one copy of each.' },
      { slug: 'kms', repo: 'cloudeko-kms', name: 'KMS', summary: 'Encrypts the keys that your programs encrypt data with.' },
      { slug: 'state', repo: 'cloudeko-state', name: 'State', summary: 'A key-value store for JSON, kept in memory, Redis, or SQL.' },
      { slug: 'pubsub', repo: 'cloudeko-pubsub', name: 'Pub/Sub', summary: 'Topics and subscriptions, with at-least-once delivery.' },
    ],
  },
  {
    label: 'Libraries',
    projects: [
      { slug: 'iam', repo: 'cloudeko-iam', name: 'IAM', summary: 'Accounts, sign-in, and permissions for a Vert.x application.' },
      { slug: 'openfga', repo: 'cloudeko-openfga', name: 'OpenFGA', summary: 'The OpenFGA API, with its data in your own database.' },
      { slug: 'data', repo: 'cloudeko-data', name: 'Data', summary: 'Reads and writes table rows as your own Java types.' },
      { slug: 'schema', repo: 'cloudeko-schema', name: 'Schema', summary: 'Generates SQL migrations from protobuf messages.' },
      { slug: 'database', repo: 'cloudeko-database', name: 'Database', summary: 'Builds SQL for PostgreSQL, MariaDB, SQL Server, and SQLite.' },
      { slug: 'aip', repo: 'cloudeko-aip', name: 'AIP', summary: 'Turns the filter and order of a List request into SQL.' },
    ],
  },
  {
    label: 'Command line',
    projects: [
      { slug: 'cloudeko', repo: 'cloudeko', name: 'Cloudeko', summary: 'Builds, runs, and ships an application that you declare in cloudeko.yaml.' },
    ],
  },
];

export const projects = groups.flatMap((group) => group.projects);
