/** The projects of the site, by group, in the order the sidebar and the homepage show them. */
export const groups = [
  {
    label: 'Services',
    projects: [
      { slug: 'supervisor', repo: 'cloudeko-supervisor', name: 'Supervisor', summary: 'Runs the processes of a machine and keeps their output.' },
      { slug: 'artifacts', repo: 'cloudeko-artifacts', name: 'Artifacts', summary: 'Downloads files once, checks them and keeps them by digest.' },
      { slug: 'kms', repo: 'cloudeko-kms', name: 'KMS', summary: 'Encrypts data keys with one key that never leaves it.' },
      { slug: 'state', repo: 'cloudeko-state', name: 'State', summary: 'Stores JSON values by key, in memory, Redis or SQL.' },
      { slug: 'pubsub', repo: 'cloudeko-pubsub', name: 'Pub/Sub', summary: 'Delivers events from topics to subscriptions, at least once.' },
    ],
  },
  {
    label: 'Libraries',
    projects: [
      { slug: 'iam', repo: 'cloudeko-iam', name: 'IAM', summary: 'Accounts, sign-in, permissions and keys for a Vert.x application.' },
      { slug: 'openfga', repo: 'cloudeko-openfga', name: 'OpenFGA', summary: 'The OpenFGA API, served from the database you already have.' },
      { slug: 'data', repo: 'cloudeko-data', name: 'Data', summary: 'Reads and writes the rows of a table as your own types.' },
      { slug: 'schema', repo: 'cloudeko-schema', name: 'Schema', summary: 'Generates SQL migrations from protobuf messages.' },
      { slug: 'database', repo: 'cloudeko-database', name: 'Database', summary: 'Builds SQL for four databases with one fluent API.' },
      { slug: 'aip', repo: 'cloudeko-aip', name: 'AIP', summary: 'Compiles the filters and orders of a List request to SQL.' },
    ],
  },
  {
    label: 'Command line',
    projects: [
      { slug: 'cloudeko', repo: 'cloudeko', name: 'Cloudeko', summary: 'Develops, packages and runs an application made of services.' },
    ],
  },
];

export const projects = groups.flatMap((group) => group.projects);
