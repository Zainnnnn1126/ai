const OPEN_FOOD_FACTS_URL = "https://world.openfoodfacts.org/api/v2/product";

export interface ProductLookupResult {
  name: string;
  brand: string;
  category: string;
  barcode: string;
  imageUrl: string | null;
}

export async function lookupBarcode(
  barcode: string
): Promise<ProductLookupResult | null> {
  try {
    const response = await fetch(
      `${OPEN_FOOD_FACTS_URL}/${encodeURIComponent(barcode)}.json`,
      {
        signal: AbortSignal.timeout(8_000),
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    if (data.status !== 1 || !data.product) {
      return null;
    }

    const product = data.product;

    return {
      name: product.product_name || "Unknown Product",
      brand: product.brands || "Unknown Brand",
      category: product.categories || "Uncategorized",
      barcode: product.code || barcode,
      imageUrl: product.image_url || product.image_front_url || null,
    };
  } catch {
    return null;
  }
}