/**
 * Parses page, limit, skip, and sort options from request query parameters.
 */
export const parsePaginationAndSort = (query = {}, defaultSortBy = 'createdAt') => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  const sortBy = query.sortBy || defaultSortBy;
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  return {
    page,
    limit,
    skip,
    sortBy,
    sortOrder,
    sortOptions: { [sortBy]: sortOrder }
  };
};

/**
 * Formats pagination metadata consistently across all list endpoints.
 */
export const buildPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit) || 1;
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
};

export default { parsePaginationAndSort, buildPaginationMeta };
