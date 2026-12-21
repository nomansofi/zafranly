const productImagesByName: [string, string][] = [
  ["skincare", "/images/categories/saffron-skincare-collection.jpg"],
  ["serum", "/images/categories/saffron-skincare-collection.jpg"],
  ["face wash", "/images/categories/saffron-skincare-collection.jpg"],
  ["toner", "/images/categories/saffron-skincare-collection.jpg"],
  ["cream", "/images/categories/saffron-skincare-collection.jpg"],
  ["gel", "/images/categories/saffron-skincare-collection.jpg"],
  ["saffron", "/images/products/kashmiri-saffron-jar.jpg"],
  ["walnut", "/images/stories/kashmiri-walnuts.jpg"],
  ["sozni", "/images/products/sozni-pashmina-shawl.jpg"],
  ["pashmina", "/images/products/sozni-pashmina-shawl.jpg"],
  ["stole", "/images/products/sozni-pashmina-shawl.jpg"],
  ["papier", "/images/stories/kashmiri-artisan.jpg"],
];

const fallbackImagesByCategory: Record<string, string> = {
  "art-and-craft": "/images/stories/kashmiri-artisan.jpg",
  clothing: "/images/products/pashmina-shawl-detail.jpg",
  food: "/images/stories/kashmiri-walnuts.jpg",
  "home-decor": "/images/stories/kashmir-home.jpg",
  "home-décor": "/images/stories/kashmir-home.jpg",
  "bags-and-purses": "/images/categories/kashmiri-embroidered-bags.jpg",
  "beauty-and-products": "/images/categories/saffron-skincare-collection.jpg",
  jewellery: "/images/categories/kashmiri-jewellery.jpg",
};

const storyImagesByKeyword: [string, string][] = [
  ["saffron", "/images/stories/saffron-harvest.jpg"],
  ["walnut", "/images/stories/kashmiri-walnuts.jpg"],
  ["pashmina", "/images/stories/kashmiri-shawl-model.jpg"],
  ["shawl", "/images/stories/kashmiri-shawl-model.jpg"],
  ["artisan", "/images/stories/kashmiri-artisan.jpg"],
  ["maker", "/images/stories/kashmiri-artisan.jpg"],
  ["kashmir", "/images/stories/kashmir-home.jpg"],
];

export function productImage(images: { url: string }[], productName = "", categorySlug = "") {
  if (images[0]?.url) return images[0].url;
  const normalizedName = productName.toLowerCase();
  const matchingProductImage = productImagesByName.find(([keyword]) => normalizedName.includes(keyword));
  return matchingProductImage?.[1] || fallbackImagesByCategory[categorySlug] || "/images/stories/kashmiri-artisan.jpg";
}

export function storyImage(slug: string, title: string) {
  const text = `${slug} ${title}`.toLowerCase();
  const matchingStoryImage = storyImagesByKeyword.find(([keyword]) => text.includes(keyword));
  return matchingStoryImage?.[1] || "/images/stories/kashmir-home.jpg";
}
