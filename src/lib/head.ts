/** Page metadata in one shape, so every route sets the same tags. */
export const pageHead = (title: string, description: string, image?: string) => ({
  meta: [
    { title: `${title} | AutoTech` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | AutoTech` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    ...(image?.startsWith("https://")
      ? [
          { property: "og:image", content: image },
          { name: "twitter:image", content: image },
        ]
      : []),
  ],
});
