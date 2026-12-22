import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { groups } from './projects.js';

const linksOf = (entries) => entries.flatMap((entry) => (entry.type === 'group' ? linksOf(entry.entries) : entry));

/** Shows the pages of one project on its pages, and the list of projects everywhere else. */
export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const { project } = route.entry.data;
  if (!project) {
    route.sidebar = route.sidebar.map((group) => ({
      ...group,
      entries: group.entries.map((entry) => ({ ...linksOf([entry])[0], label: entry.label })),
    }));
    route.pagination = { prev: undefined, next: undefined };
    return;
  }
  const group = groups.findIndex(({ projects }) => projects.some(({ slug }) => slug === project.slug));
  const index = groups[group].projects.findIndex(({ slug }) => slug === project.slug);
  route.sidebar = route.sidebar[group].entries[index].entries;
  const links = linksOf(route.sidebar);
  const current = links.findIndex((link) => link.isCurrent);
  route.pagination = { prev: links[current - 1], next: links[current + 1] };
});
