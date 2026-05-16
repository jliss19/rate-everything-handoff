export const ADMIN_USER_IDS = ['cS8bMQTxrbfCxLxlPJzRpzv67b62'];

export const isAdmin = (userId: string): boolean => ADMIN_USER_IDS.includes(userId);
