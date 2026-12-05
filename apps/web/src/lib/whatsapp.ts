const link = (num: string, text: string) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
export const generalLink = (num: string) => link(num, "Hello Sri Balaji Cards, I would like to enquire about invitation cards.");
export const productLink = (num: string, p: { name: string; code: string; slug: string }) =>
  link(num, `Hello Sri Balaji Cards, I am interested in this card.\nName: ${p.name}\nProduct ID: ${p.code}\nLink: ${window.location.origin}/cards/${p.slug}`);
