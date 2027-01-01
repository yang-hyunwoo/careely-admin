import { Node } from "@tiptap/react";
import { editorMediaAlignment } from "./editorMediaAlignment";

const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const embedOrigin = "https://www.youtube-nocookie.com";
export const youtubeVideoMinWidth = 240;
export const youtubeVideoMaxWidth = 1200;

export function youtubeEmbedSrc(id: unknown) {
  return typeof id === "string" && videoIdPattern.test(id)
    ? `${embedOrigin}/embed/${id}`
    : undefined;
}

export function youtubeVideoWidth(value: unknown) {
  if (typeof value !== "string" || !/^[1-9]\d{2,3}$/.test(value)) return null;
  const width = Number(value);
  return width >= youtubeVideoMinWidth && width <= youtubeVideoMaxWidth
    ? value
    : null;
}

export function youtubeVideoId(input: string) {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }

  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    return null;
  }

  const [section, id, extra] = url.pathname.slice(1).split("/");
  let candidate: string | null = null;
  switch (url.hostname) {
    case "youtu.be":
      candidate = id === undefined ? section : null;
      break;
    case "youtube.com":
    case "www.youtube.com":
    case "m.youtube.com":
      if (section === "watch" && id === undefined) {
        candidate = url.searchParams.get("v");
      } else if (
        ["embed", "live", "shorts"].includes(section) &&
        extra === undefined
      ) {
        candidate = id ?? null;
      }
      break;
    case "www.youtube-nocookie.com":
      candidate =
        section === "embed" && extra === undefined ? (id ?? null) : null;
      break;
  }

  return candidate && videoIdPattern.test(candidate) ? candidate : null;
}

export const YoutubeVideo = Node.create({
  name: "youtubeVideo",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      videoId: { default: null, rendered: false },
      width: {
        default: null,
        rendered: false,
        parseHTML: (element) =>
          youtubeVideoWidth(element.getAttribute("width")),
      },
      alignment: {
        default: "left",
        rendered: false,
        parseHTML: (element) =>
          editorMediaAlignment(element.getAttribute("data-align")),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: "iframe[src]",
        getAttrs(element) {
          const src = element.getAttribute("src") ?? "";
          const id = youtubeVideoId(src);
          return id && src === `${embedOrigin}/embed/${id}`
            ? {
                videoId: id,
                width: youtubeVideoWidth(element.getAttribute("width")),
              }
            : false;
        },
      },
    ];
  },

  renderHTML({ node }) {
    const src = youtubeEmbedSrc(node.attrs.videoId);
    if (!src) return ["div"];
    const width = youtubeVideoWidth(node.attrs.width);
    const alignment = editorMediaAlignment(node.attrs.alignment);

    return [
      "iframe",
      {
        src,
        ...(width && { width }),
        ...(alignment !== "left" && { "data-align": alignment }),
        title: "YouTube 동영상",
        loading: "lazy",
        referrerpolicy: "strict-origin-when-cross-origin",
        allowfullscreen: "",
      },
    ];
  },
});
