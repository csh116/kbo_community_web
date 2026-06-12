export const maxPostAttachments = 3;
export const maxImageUploadBytes = 10 * 1024 * 1024;
export const maxVideoUploadBytes = 50 * 1024 * 1024;

export type PostAttachmentInput = {
  url: string;
  mediaType: "IMAGE" | "VIDEO";
  mimeType: string;
  fileName: string;
  size: number;
  position: number;
};

export const allowedUploadTypes = new Map<string, { extension: string; mediaType: "IMAGE" | "VIDEO"; maxBytes: number }>([
  ["image/jpeg", { extension: "jpg", mediaType: "IMAGE", maxBytes: maxImageUploadBytes }],
  ["image/png", { extension: "png", mediaType: "IMAGE", maxBytes: maxImageUploadBytes }],
  ["image/webp", { extension: "webp", mediaType: "IMAGE", maxBytes: maxImageUploadBytes }],
  ["image/gif", { extension: "gif", mediaType: "IMAGE", maxBytes: maxImageUploadBytes }],
  ["video/mp4", { extension: "mp4", mediaType: "VIDEO", maxBytes: maxVideoUploadBytes }],
  ["video/webm", { extension: "webm", mediaType: "VIDEO", maxBytes: maxVideoUploadBytes }]
]);
