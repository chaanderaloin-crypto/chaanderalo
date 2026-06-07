// Empty defaults — all real data is managed through the admin panel and persisted in localStorage.
const mockCategories = [];
const mockProducts = [];
const mockBanners = [];
const mockAnnouncements = [
  "Free Shipping on Orders Above ₹999",
  "Welcome to Chaanderalo",
];
 
async function fetchWithFallback(path, fallback) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!baseUrl) return fallback;
 
  try {
    const response = await fetch(`${baseUrl}${path}`);
    if (!response.ok) throw new Error(`Request failed for ${path}`);
    return await response.json();
  } catch (error) {
    console.warn(`Using fallback data for ${path}`, error);
    return fallback;
  }
}
 
export async function getStoreData() {
  const [categories, products, banners, announcements] = await Promise.all([
    fetchWithFallback("/categories", mockCategories),
    fetchWithFallback("/products", mockProducts),
    fetchWithFallback("/banners", mockBanners),
    fetchWithFallback("/announcements", mockAnnouncements),
  ]);
 
  return { categories, products, banners, announcements };
}
 
export { mockAnnouncements, mockBanners, mockCategories, mockProducts };
 