export interface ICategoryBase {
  id: string;
  name: string;
  slug: string;
  videoCount: number;
}

export interface IFeaturedCategory extends ICategoryBase {
  imageUrl: string;
  priority: number;
  isFeatured?: boolean;
  isTrending?: boolean;
}

// 🎯 1. Generic paginated response interface
export interface CategoriesPaginated {
  categories: ICategoryBase[] | null;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}
