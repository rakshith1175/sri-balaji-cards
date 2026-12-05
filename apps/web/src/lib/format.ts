export const inr = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN");
export const availabilityLabel: Record<string, string> = { IN_STOCK: "In stock", MADE_TO_ORDER: "Made to order", OUT_OF_STOCK: "Out of stock" };
// Ask Cloudinary for a right-sized, modern-format copy of an image.
export const opt = (url: string, w: number) => url.includes("/image/upload/") ? url.replace("/image/upload/", `/image/upload/f_auto,q_auto,w_${w}/`) : url;
