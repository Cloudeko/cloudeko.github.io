# cloudeko.github.io

The website of Cloudeko: the homepage, and the documentation of each project. It is a static site, built with
[Astro](https://astro.build) and [Starlight](https://starlight.astro.build), on GitHub Pages.

The documentation stays in the repository of each project. `npm run sync` copies the `docs/` folder and the README of
the latest release of each project into the site. A project without a release uses its `main` branch.

## Run the site

You need Node.js 24 or later. With [nvm](https://github.com/nvm-sh/nvm), `nvm install` reads the version from
`.nvmrc`:

```sh
nvm install
npm ci
npm run sync
npm run dev
```

To see changes that you have not released, sync from the folder with your working copies:

```sh
npm run sync -- --local ..
```

## Add a project

Add the project to `src/projects.js`. The sidebar, the homepage, and the list of projects read this file.

## License

[Apache License 2.0](LICENSE)
