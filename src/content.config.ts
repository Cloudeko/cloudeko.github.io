import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

const project = z.object({ slug: z.string(), name: z.string(), repo: z.string(), version: z.string().nullable() });

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({ extend: z.object({ project: project.optional() }) }),
  }),
};
