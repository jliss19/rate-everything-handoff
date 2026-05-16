import {
  ref,
  push,
  set,
  get,
  onValue,
  off,
  query,
  orderByChild,
  equalTo,
  update,
  remove,
  getDatabase
} from 'firebase/database';
import { database } from './firebase';

export interface Rating {
  id?: string;
  itemId: string;
  rating: number;
  review?: string;
  userId: string;
  timestamp: number;
  userName?: string;
  userEmail?: string;
  subRatings?: Record<string, number>;
  helpfulVotes?: Record<string, boolean>;
  reviewLikes?: Record<string, boolean>;
  reviewDislikes?: Record<string, boolean>;
}

export interface DatabaseItem {
  id: string;
  pageid: number;
  title: string;
  description: string;
  extract: string;
  thumbnail?: string;
  createdAt: number;
  updatedAt: number;
  category?: string;  // predefined category name e.g. "Movies"
  creatorName?: string;
  creatorId?: string;
}

export interface ForumPost {
  id?: string;
  itemid: string;
  title: string;
  post?: string;
  category?: string;
  createdAt: number;
  updatedAt: string;
  userName: string;
  userid: string;
  likes: number;
  dislikes?: number;
  likesBy?: Record<string, boolean>;
  dislikesBy?: Record<string, boolean>;
  parentid: string;
  isReply: boolean;
  replies: Record<string, ForumPost>;
}

export interface PrivacySettings {
  showRatings: boolean;
  showBookmarks: boolean;
  showPosts: boolean;
  showComments: boolean;
  showItems: boolean;
}

export const DEFAULT_PRIVACY: PrivacySettings = {
  showRatings: true,
  showBookmarks: true,
  showPosts: true,
  showComments: true,
  showItems: true,
};

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  photoURL?: string;
  profileDescription?: string;
  createdAt: number;
  updatedAt: number;
  privacySettings?: PrivacySettings;
}

export interface ItemStats {
  averageRating: number;
  totalRatings: number;
  ratings: { [key: string]: Rating };
}

export interface ItemEditRequest {
  id?: string;
  pageid: number;
  title: string;
  newTitle?: string;
  description: string;
  newDescription?: string;
  reason: string;
  createdAt: number;
  userName: string;
  userid: string;
  status: 'pending' | 'approved' | 'rejected';
  reasonForRejection?: string;
}

export const getCount = async (path: string): Promise<number> => {
  const dbRef = ref(database, path);
  try {
    const snapshot = await get(dbRef);
    if (snapshot.exists()) {
      return snapshot.size;
    } else {
      return 0;
    }
  } catch (error) {
    console.error("Error getting item count:", error);
    return -1;
  }
}

// Utility function to remove undefined values from objects (Firebase doesn't allow undefined)
const removeUndefinedValues = (obj: any): any => {
  const cleaned: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

export const createOrUpdateItemEditRequest = async (request: {
  id?: string;
  pageid: number;
  title: string;
  newTitle?: string;
  description: string;
  newDescription?: string;
  reason: string;
  userName: string;
  userid: string;
  status?: 'pending' | 'approved' | 'rejected';
  reasonForRejection?: string;
}, ): Promise<string> => {
  const requestsRef = ref(database, 'itemEditRequests');
  if (request.id) {
    const requestRef = ref(database, `itemEditRequests/${request.id}`);
    const updatedRequest = {
      ...request,
      status: request.status || 'pending',
      reasonForRejection: request.reasonForRejection || null,
    };
    await set(requestRef, removeUndefinedValues(updatedRequest));
    return request.id;
  } else {
    const newRequestRef = push(requestsRef);
    const newRequest: ItemEditRequest = {
      id: newRequestRef.key!,
      pageid: request.pageid,
      title: request.title,
      newTitle: request.newTitle,
      description: request.description,
      newDescription: request.newDescription,
      reason: request.reason,
      status: 'pending',
      userName: request.userName,
      userid: request.userid,
      reasonForRejection: "",
      createdAt: Date.now()
    };
    await set(newRequestRef, removeUndefinedValues(newRequest));
    console.log('New edit request created successfully. ID:', newRequestRef.key);
    return newRequest.id;
  }
};

export const createOrUpdateForumPost = async (forumPost: {
  id?: string;
  itemid?: string;
  title?: string;
  likes?: number;
  post?: string;
  category?: string;
  parentid?: string;
  isReply?: boolean;
  replies?: Record<string, ForumPost>;
}, userInfo?: {
  name?: string;
  id?: string;
}): Promise<string> => {
  const itemsRef = ref(database, 'forums');
  let tempIsReply; let tempItemId; let tempParentID;
  if (forumPost.id) {
    const itemQuery = query(itemsRef, orderByChild('id'), equalTo(forumPost.id));
    const snapshot = await get(itemQuery);
    if (snapshot.exists()) {
      const existingPost = Object.values(snapshot.val())[0] as ForumPost;
      const itemRef = ref(database, `forums/${existingPost.id}`);
      const updatedPost: ForumPost = {
        ...existingPost,
        title: forumPost.title,
        post: forumPost.post,
        updatedAt: Date().toLocaleString(),
        likes: forumPost.likes
      };
      await set(itemRef, removeUndefinedValues(updatedPost));
      return existingPost.id;
    }
  } else {
    let newItemRef;
    if(forumPost.isReply){
      newItemRef = push(ref(database, `forums/${forumPost.parentid}/replies`));
    } else { newItemRef = push(itemsRef); }
    if (forumPost.parentid) {
      tempIsReply = true; tempParentID = forumPost.parentid;
    } else { tempIsReply = false; tempParentID = "N/A" }
    if (!forumPost.itemid) {
      tempItemId = "N/A";
    } else { tempItemId = forumPost.itemid }
    const newPost: ForumPost = {
      id: newItemRef.key!,
      itemid: tempItemId,
      title: forumPost.title,
      post: forumPost.post,
      ...(forumPost.category ? { category: forumPost.category } : {}),
      createdAt: Date.now(),
      updatedAt: new Date().toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' }),
      likes: 0,
      userName: userInfo.name,
      userid: userInfo.id,
      parentid: tempParentID,
      isReply: tempIsReply,
      replies: {}
    };
    await set(newItemRef, removeUndefinedValues(newPost));
    console.log('New post created successfully! ID:', newItemRef.key);
    return newItemRef.key!;
  }
}

// Create or update an item in the database
export const createOrUpdateItem = async (item: {
  pageid: number;
  title: string;
  description: string;
  extract: string;
  thumbnail?: string;
  category?: string;
}, userInfo?: {
  name?: string;
  id?: string;
}): Promise<string> => {
  console.log('Creating/updating item:', item.title);
  const itemsRef = ref(database, 'items');
  const itemQuery = query(itemsRef, orderByChild('pageid'), equalTo(item.pageid));
  const snapshot = await get(itemQuery);
  if (snapshot.exists()) {
    // Item exists → update
    console.log('Item exists, updating...');
    const [existingKey, existingData] = Object.entries(snapshot.val())[0];
    const existingItem = existingData as DatabaseItem;
    const itemRef = ref(database, `items/${existingKey}`);
    const updatedItem: DatabaseItem = {
      ...existingItem,
      id: existingKey,
      title: item.title,
      description: item.description,
      extract: item.extract,
      thumbnail: item.thumbnail,
      updatedAt: Date.now(),
      ...(item.category !== undefined && { category: item.category }),
    };
    await set(itemRef, removeUndefinedValues(updatedItem));
    console.log('Item updated successfully!');
    return existingKey;
  } else {
    // Item does not exist → create
    console.log('Creating new item...');
    const newItemRef = push(itemsRef);
    const newItem: DatabaseItem = {
      id: newItemRef.key!,
      pageid: item.pageid,
      title: item.title,
      description: item.description,
      extract: item.extract,
      thumbnail: item.thumbnail,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      category: item.category,
      creatorName: userInfo?.name,
      creatorId: userInfo?.id,
    };
    await set(newItemRef, removeUndefinedValues(newItem));
    console.log('New item created successfully! ID:', newItemRef.key);
    return newItemRef.key!;
  }
};

// Get an item by pageid
export const getItemByPageId = async (pageid: number): Promise<DatabaseItem | null> => {
  const itemsRef = ref(database, 'items');
  const itemQuery = query(itemsRef, orderByChild('pageid'), equalTo(pageid));
  const snapshot = await get(itemQuery);

  if (snapshot.exists()) {
    const items = snapshot.val();
    return Object.values(items)[0] as DatabaseItem;
  }
  return null;
};

// Validate rating data
const validateRating = (rating: Omit<Rating, 'id' | 'timestamp'>): void => {
  if (!rating.itemId || typeof rating.itemId !== 'string') {
    throw new Error('Item ID is required and must be a string');
  }
  if (!rating.userId || typeof rating.userId !== 'string') {
    throw new Error('User ID is required and must be a string');
  }
  if (!rating.rating || typeof rating.rating !== 'number' || rating.rating < 0.5 || rating.rating > 5 || rating.rating % 0.5 !== 0) {
    throw new Error('Rating must be a multiple of 0.5 between 0.5 and 5');
  }
  if (rating.review && typeof rating.review !== 'string') {
    throw new Error('Review must be a string if provided');
  }
  if (rating.review && rating.review.length > 1000) {
    throw new Error('Review must be 1000 characters or less');
  }
};

// Check if user has already rated this item
export const getUserRatingForItem = async (itemId: string, userId: string): Promise<Rating | null> => {
  const ratingsRef = ref(database, 'ratings');
  const userRatingsQuery = query(
    ratingsRef,
    orderByChild('itemId'),
    equalTo(itemId)
  );

  const snapshot = await get(userRatingsQuery);
  if (snapshot.exists()) {
    const ratings = snapshot.val();
    for (const ratingId in ratings) {
      if (ratings[ratingId].userId === userId) {
        return { ...ratings[ratingId], id: ratingId };
      }
    }
  }
  return null;
};

// Add a new rating (now creates/updates item first)
export const addRating = async (
  rating: Omit<Rating, 'id' | 'timestamp'>,
  item: {
    pageid: number;
    title: string;
    description: string;
    extract: string;
    thumbnail?: string;
  },
  userInfo?: {
    name?: string;
    email?: string;
  }
): Promise<string> => {
  try {
    // Validate rating data
    validateRating(rating);

    // Check if user has already rated this item
    const existingRating = await getUserRatingForItem(rating.itemId, rating.userId);
    if (existingRating) {
      throw new Error('You have already rated this item. Use updateRating to modify your rating.');
    }

    // First, ensure the item exists in the database
    const itemId = await createOrUpdateItem(item);

    // Then add the rating
    const ratingsRef = ref(database, 'ratings');
    const newRatingRef = push(ratingsRef);

    const ratingData: any = {
      itemId: rating.itemId,
      rating: rating.rating,
      userId: rating.userId,
      id: newRatingRef.key!,
      timestamp: Date.now(),
      userName: userInfo?.name,
      userEmail: userInfo?.email
    };

    // Only include review if it's not undefined
    if (rating.review !== undefined) {
      ratingData.review = rating.review;
    }

    await set(newRatingRef, removeUndefinedValues(ratingData));
    console.log('✅ Rating added successfully:', newRatingRef.key);
    return newRatingRef.key!;
  } catch (error) {
    console.error('❌ Error adding rating:', error);
    throw error;
  }
};

// Get all ratings for a specific item
export const getItemRatings = (itemId: string, callback: (ratings: Rating[]) => void) => {
  const ratingsRef = ref(database, 'ratings');
  const itemRatingsQuery = query(ratingsRef, orderByChild('itemId'), equalTo(itemId));

  const unsubscribe = onValue(itemRatingsQuery, (snapshot) => {
    const ratings: Rating[] = [];
    snapshot.forEach((childSnapshot) => {
      ratings.push(childSnapshot.val());
    });
    callback(ratings);
  });

  return unsubscribe;
};

// Get item statistics (average rating, total count)
export const getItemStats = async (itemId: string): Promise<ItemStats> => {
  const ratingsRef = ref(database, 'ratings');
  /*
  if (!itemId) {
    console.warn("getItemStats called with invalid itemId:", itemId);
    return { averageRating: 0, totalRatings: 0, ratings: {} };
  */
  const itemRatingsQuery = query(ratingsRef, orderByChild('itemId'), equalTo(itemId));

  const snapshot = await get(itemRatingsQuery);
  const ratings: Rating[] = [];

  snapshot.forEach((childSnapshot) => {
    ratings.push(childSnapshot.val());
  });

  const totalRatings = ratings.length;
  const averageRating = totalRatings > 0
    ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / totalRatings
    : 0;
  return {
    averageRating,
    totalRatings,
    ratings: ratings.reduce((acc, rating) => {
      acc[rating.id!] = rating;
      return acc;
    }, {} as { [key: string]: Rating })
  };
};

// Update a rating
export const updateRating = async (
  ratingId: string,
  updates: Partial<Omit<Rating, 'id' | 'userId' | 'itemId'>>,
  userId: string
): Promise<void> => {
  try {
    // First, verify the rating exists and belongs to the user
    const ratingRef = ref(database, `ratings/${ratingId}`);
    const snapshot = await get(ratingRef);

    if (!snapshot.exists()) {
      throw new Error('Rating not found');
    }

    const existingRating = snapshot.val() as Rating;
    if (existingRating.userId !== userId) {
      throw new Error('You can only update your own ratings');
    }

    // Validate rating if it's being updated
    if (updates.rating !== undefined) {
      if (typeof updates.rating !== 'number' || updates.rating < 1 || updates.rating > 5) {
        throw new Error('Rating must be a number between 1 and 5');
      }
    }

    // Validate review if it's being updated
    if (updates.review !== undefined) {
      if (updates.review && typeof updates.review !== 'string') {
        throw new Error('Review must be a string if provided');
      }
      if (updates.review && updates.review.length > 1000) {
        throw new Error('Review must be 1000 characters or less');
      }
    }

    // Add timestamp for the update
    const updateData = {
      ...updates,
      timestamp: Date.now()
    };

    await update(ratingRef, removeUndefinedValues(updateData));
    console.log('Rating updated successfully:', ratingId);
  } catch (error) {
    console.error('Error updating rating:', error);
    throw error;
  }
};

// Delete a rating
export const deleteRating = async (ratingId: string, userId: string): Promise<void> => {
  try {
    // First, verify the rating exists and belongs to the user
    const ratingRef = ref(database, `ratings/${ratingId}`);
    const snapshot = await get(ratingRef);

    if (!snapshot.exists()) {
      throw new Error('Rating not found');
    }

    const existingRating = snapshot.val() as Rating;
    if (existingRating.userId !== userId) {
      throw new Error('You can only delete your own ratings');
    }

    await remove(ratingRef);
    console.log('Rating deleted successfully:', ratingId);
  } catch (error) {
    console.error('Error deleting rating:', error);
    throw error;
  }
};

export const deleteForumPost = async (postid: string, userid: string): Promise<void> => {
  try {
    const ratingRef = ref(database, `forums/${postid}`);
    const snapshot = await get(ratingRef);

    if (!snapshot.exists()) {
      throw new Error('Rating not found');
    }

    const existingPost = snapshot.val() as ForumPost;
    if (existingPost.userid !== userid) {
      throw new Error('You can only delete your own ratings');
    }

    await remove(ratingRef);
    console.log('Rating deleted successfully:', postid);
  } catch (error) {
    console.error('Error deleting rating:', error);
    throw error;
  }
}

// Get recent ratings (for homepage)
export const getRecentRatings = (limit: number = 10, callback: (ratings: Rating[]) => void) => {
  const ratingsRef = ref(database, 'ratings');
  const recentQuery = query(ratingsRef, orderByChild('timestamp'));

  const unsubscribe = onValue(recentQuery, (snapshot) => {
    const ratings: Rating[] = [];
    snapshot.forEach((childSnapshot) => {
      ratings.push(childSnapshot.val());
    });

    // Sort by timestamp descending and limit
    const sortedRatings = ratings
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);

    callback(sortedRatings);
  });

  return unsubscribe;
};

// Get all items from database
export const getAllItems = async (): Promise<DatabaseItem[]> => {
  const itemsRef = ref(database, 'items');
  const snapshot = await get(itemsRef);

  if (snapshot.exists()) {
    return Object.values(snapshot.val()) as DatabaseItem[];
  }
  return [];
};

export const getAllUserItems = async (): Promise<DatabaseItem[]> => {
  const itemsRef = ref(database, 'items');
  const snapshot = await get(itemsRef);
  const items: DatabaseItem[] = [];
  if (snapshot.exists()) {
    snapshot.forEach((childSnapshot) => {const item = childSnapshot.val() as DatabaseItem;
      if (item.creatorId) {
        items.push(item);
      }
    });
  }
  return items;
};

export const getUserItems = async (userId: string): Promise<DatabaseItem[]> => {
  const itemsRef = ref(database, 'items');
  const userItemsQuery = query(itemsRef, orderByChild('creatorId'), equalTo(userId));
  const snapshot = await get(userItemsQuery);
  const items: DatabaseItem[] = [];

  if (snapshot.exists()) {
    snapshot.forEach((childSnapshot) => {
      items.push({ ...childSnapshot.val(), id: childSnapshot.key });
    });
  }

  return items;
};

export const deleteItem = async (itemId: string): Promise<void> => {
  await remove(ref(database, `items/${itemId}`));
};

export const getAllUserCreatedItems = async (): Promise<DatabaseItem[]> => {
  const snap = await get(ref(database, 'items'));
  if (!snap.exists()) return [];
  const items: DatabaseItem[] = [];
  snap.forEach((child) => {
    const item = child.val() as DatabaseItem;
    if (item.creatorId) items.push({ ...item, id: child.key! });
  });
  return items.sort((a, b) => b.createdAt - a.createdAt);
};

export type ItemRequestStatus = 'pending' | 'approved' | 'declined';

export interface ItemRequest {
  id?: string;
  userId: string;
  userName: string;
  title: string;
  description: string;
  category?: string;
  status: ItemRequestStatus;
  createdAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
}

export const submitItemRequest = async (
  data: Pick<ItemRequest, 'userId' | 'userName' | 'title' | 'description' | 'category'>
): Promise<string> => {
  const requestsRef = ref(database, 'itemRequests');
  const newRef = push(requestsRef);
  await set(newRef, {
    ...data,
    id: newRef.key,
    status: 'pending',
    createdAt: Date.now(),
  });
  return newRef.key!;
};

export const getItemRequests = async (): Promise<ItemRequest[]> => {
  const snap = await get(ref(database, 'itemRequests'));
  if (!snap.exists()) return [];
  const requests: ItemRequest[] = [];
  snap.forEach((child) => requests.push({ ...child.val(), id: child.key }));
  return requests.sort((a, b) => b.createdAt - a.createdAt);
};

export const getUserItemRequests = async (userId: string): Promise<ItemRequest[]> => {
  const q = query(ref(database, 'itemRequests'), orderByChild('userId'), equalTo(userId));
  const snap = await get(q);
  if (!snap.exists()) return [];
  const requests: ItemRequest[] = [];
  snap.forEach((child) => requests.push({ ...child.val(), id: child.key }));
  return requests.sort((a, b) => b.createdAt - a.createdAt);
};

export const approveItemRequest = async (
  requestId: string,
  adminId: string,
  request: ItemRequest
): Promise<void> => {
  await createOrUpdateItem(
    {
      pageid: Date.now(),
      title: request.title,
      description: request.description.slice(0, 150),
      extract: request.description,
      category: request.category,
    },
    { name: request.userName, id: request.userId }
  );
  await update(ref(database, `itemRequests/${requestId}`), {
    status: 'approved',
    reviewedAt: Date.now(),
    reviewedBy: adminId,
  });
};

export const declineItemRequest = async (requestId: string, adminId: string): Promise<void> => {
  await update(ref(database, `itemRequests/${requestId}`), {
    status: 'declined',
    reviewedAt: Date.now(),
    reviewedBy: adminId,
  });
};

export const getTopLevelForumPosts = async (): Promise<ForumPost[]> => {
  const snap = await get(ref(database, 'forums'));
  if (!snap.exists()) return [];
  const posts: ForumPost[] = [];
  snap.forEach((child) => {
    const post = child.val() as ForumPost;
    if (!post.isReply) posts.push({ ...post, id: child.key! });
  });
  return posts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
};

export const getPostById = async (postId: string): Promise<ForumPost | null> => {
  const snap = await get(ref(database, `forums/${postId}`));
  return snap.exists() ? ({ ...snap.val(), id: postId } as ForumPost) : null;
};

export const getPostReplies = async (postId: string): Promise<ForumPost[]> => {
  const snap = await get(ref(database, `forums/${postId}/replies`));
  if (!snap.exists()) return [];
  return Object.entries(snap.val() as Record<string, ForumPost>)
    .map(([id, r]) => ({ ...r, id }))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
};

// Delete any forum node by its full firebase path (works for posts, replies, nested replies)
export const deleteForumNode = async (fullPath: string, userId: string): Promise<void> => {
  const nodeRef = ref(database, fullPath);
  const snap = await get(nodeRef);
  if (!snap.exists()) throw new Error('Not found');
  const node = snap.val() as ForumPost;
  if (node.userid !== userId) throw new Error('Not your post');
  await remove(nodeRef);
};

export const likeForumPost = async (postId: string, userId: string): Promise<{ likes: number; dislikes: number }> => {
  const postRef = ref(database, `forums/${postId}`);
  const snap = await get(postRef);
  if (!snap.exists()) throw new Error('Post not found');
  const data = snap.val() as ForumPost;
  const likesBy = data.likesBy || {};
  const dislikesBy = data.dislikesBy || {};
  if (likesBy[userId]) {
    return { likes: data.likes || 0, dislikes: data.dislikes || 0 };
  }
  const newLikes = (data.likes || 0) + 1;
  let newDislikes = data.dislikes || 0;
  const updates: Record<string, any> = { likes: newLikes, [`likesBy/${userId}`]: true };
  if (dislikesBy[userId]) {
    newDislikes = Math.max(0, newDislikes - 1);
    updates.dislikes = newDislikes;
    updates[`dislikesBy/${userId}`] = null;
  }
  await update(postRef, updates);
  return { likes: newLikes, dislikes: newDislikes };
};

export const dislikeForumPost = async (postId: string, userId: string): Promise<{ likes: number; dislikes: number }> => {
  const postRef = ref(database, `forums/${postId}`);
  const snap = await get(postRef);
  if (!snap.exists()) throw new Error('Post not found');
  const data = snap.val() as ForumPost;
  const likesBy = data.likesBy || {};
  const dislikesBy = data.dislikesBy || {};
  if (dislikesBy[userId]) {
    return { likes: data.likes || 0, dislikes: data.dislikes || 0 };
  }
  const newDislikes = (data.dislikes || 0) + 1;
  let newLikes = data.likes || 0;
  const updates: Record<string, any> = { dislikes: newDislikes, [`dislikesBy/${userId}`]: true };
  if (likesBy[userId]) {
    newLikes = Math.max(0, newLikes - 1);
    updates.likes = newLikes;
    updates[`likesBy/${userId}`] = null;
  }
  await update(postRef, updates);
  return { likes: newLikes, dislikes: newDislikes };
};

export const likeForumNode = async (nodePath: string, userId: string): Promise<{ likes: number; dislikes: number }> => {
  const nodeRef = ref(database, nodePath);
  const snap = await get(nodeRef);
  if (!snap.exists()) throw new Error('Node not found');
  const data = snap.val() as ForumPost;
  const likesBy = data.likesBy || {};
  const dislikesBy = data.dislikesBy || {};
  if (likesBy[userId]) {
    return { likes: data.likes || 0, dislikes: data.dislikes || 0 };
  }
  const newLikes = (data.likes || 0) + 1;
  let newDislikes = data.dislikes || 0;
  const updates: Record<string, any> = { likes: newLikes, [`likesBy/${userId}`]: true };
  if (dislikesBy[userId]) {
    newDislikes = Math.max(0, newDislikes - 1);
    updates.dislikes = newDislikes;
    updates[`dislikesBy/${userId}`] = null;
  }
  await update(nodeRef, updates);
  return { likes: newLikes, dislikes: newDislikes };
};

export const dislikeForumNode = async (nodePath: string, userId: string): Promise<{ likes: number; dislikes: number }> => {
  const nodeRef = ref(database, nodePath);
  const snap = await get(nodeRef);
  if (!snap.exists()) throw new Error('Node not found');
  const data = snap.val() as ForumPost;
  const likesBy = data.likesBy || {};
  const dislikesBy = data.dislikesBy || {};
  if (dislikesBy[userId]) {
    return { likes: data.likes || 0, dislikes: data.dislikes || 0 };
  }
  const newDislikes = (data.dislikes || 0) + 1;
  let newLikes = data.likes || 0;
  const updates: Record<string, any> = { dislikes: newDislikes, [`dislikesBy/${userId}`]: true };
  if (likesBy[userId]) {
    newLikes = Math.max(0, newLikes - 1);
    updates.likes = newLikes;
    updates[`likesBy/${userId}`] = null;
  }
  await update(nodeRef, updates);
  return { likes: newLikes, dislikes: newDislikes };
};

export const getItemRatingCount = async (itemId: string): Promise<number> => {
  const ratingsRef = ref(database, 'ratings');
  const q = query(ratingsRef, orderByChild('itemId'), equalTo(String(itemId)));
  const snap = await get(q);
  return snap.exists() ? snap.size : 0;
};

export const getAllForums = async (): Promise<ForumPost[]> => {
  const itemsRef = ref(database, 'forums');
  const snapshot = await get(itemsRef);

  if (snapshot.exists()) {
    return Object.values(snapshot.val()) as ForumPost[];
  }
  return [];
};

export const getAllForumsForTag = async (tag: string, val: any): Promise<ForumPost[]> => {
  const postRef = ref(database, `forums/${tag}/`);
  const tagPostQuery = query(postRef, orderByChild(tag), equalTo(val));
  const snapshot = await get(tagPostQuery);
  const posts: ForumPost[] = [];

  if (snapshot.exists()) {
    return Object.values(snapshot.val()) as ForumPost[];
  }
  return [];
};

export async function getForumWithReplies(forumId: string): Promise<ForumPost[]> {
  const allPosts: ForumPost[] = [];

  async function fetchRecursive(id: string, parentId: string | null = null) {
    // Get the main post
    const forumRef = ref(database, `forums/${id}/data`);
    const snapshot = await get(forumRef);
    if (!snapshot.exists()) return;

    const postData = snapshot.val();
    const post: ForumPost = { id, parentId, ...postData };
    allPosts.push(post);

    // Get replies
    const repliesRef = ref(database, `forums/${id}/data/replies`);
    const repliesSnap = await get(repliesRef);
    if (!repliesSnap.exists()) return;

    const replies = repliesSnap.val();
    for (const replyId in replies) {
      await fetchRecursive(replyId, id);
    }
  }

  await fetchRecursive(forumId);
  return allPosts;
}

export function postWithRepliesToArray(post: ForumPost): ForumPost[] {
  let i: number;
  let replies = post.replies ? Object.values(post.replies) : [];
  while(replies[i]) {
    if (replies[i].replies){ replies = [...replies, ...postWithRepliesToArray(replies[i])] }
    i++;
  }
  console.log(replies);
  return [...replies];
}

// Get items with their statistics
export const getItemsWithStats = async (): Promise<(DatabaseItem & { stats: ItemStats })[]> => {
  const items = await getAllItems();
  const itemsWithStats = await Promise.all(
    items.map(async (item) => {
      const stats = await getItemStats(item.pageid.toString());
      return { ...item, stats };
    })
  );
  return itemsWithStats;
};

// Get all ratings by a specific user
export const getUserRatings = async (userId: string): Promise<Rating[]> => {
  const ratingsRef = ref(database, 'ratings');
  const userRatingsQuery = query(ratingsRef, orderByChild('userId'), equalTo(userId));

  const snapshot = await get(userRatingsQuery);
  const ratings: Rating[] = [];

  if (snapshot.exists()) {
    snapshot.forEach((childSnapshot) => {
      ratings.push({ ...childSnapshot.val(), id: childSnapshot.key });
    });
  }

  return ratings.sort((a, b) => b.timestamp - a.timestamp); // Sort by newest first
};

// Get all ratings by a specific user (real-time listener)
export const getUserRatingsRealtime = (userId: string, callback: (ratings: Rating[]) => void) => {
  const ratingsRef = ref(database, 'ratings');
  const userRatingsQuery = query(ratingsRef, orderByChild('userId'), equalTo(userId));
  
  const unsubscribe = onValue(userRatingsQuery, (snapshot) => {
    const ratings: Rating[] = [];
    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot) => {
        ratings.push({ ...childSnapshot.val(), id: childSnapshot.key });
      });
    }
    // Sort by newest first
    const sortedRatings = ratings.sort((a, b) => b.timestamp - a.timestamp);
    callback(sortedRatings);
  });
  
  return unsubscribe;
};

// Get all forum posts by a specific user
export const getUserForumPosts = async (userId: string): Promise<ForumPost[]> => {
  try {
    const forumsRef = ref(database, 'forums');
    const snapshot = await get(forumsRef);
    const posts: ForumPost[] = [];

    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot) => {
        const post = childSnapshot.val() as ForumPost;
        // Filter posts that belong to this user and are not replies
        if (post.userid === userId && !post.isReply) {
          posts.push({ ...post, id: childSnapshot.key });
        }
      });
    }

    return posts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); // Sort by newest first
  } catch (error) {
    console.error('Error getting user forum posts:', error);
    throw error;
  }
};

// Get all forum replies/comments by a specific user
export const getUserForumReplies = async (userId: string): Promise<ForumPost[]> => {
  try {
    const forumsRef = ref(database, 'forums');
    const snapshot = await get(forumsRef);
    const replies: ForumPost[] = [];

    const collectReplies = (repliesMap: Record<string, ForumPost>, postTitle: string) => {
      Object.entries(repliesMap).forEach(([replyId, reply]) => {
        if (reply.userid === userId) {
          replies.push({ ...reply, id: replyId, title: postTitle });
        }
        if (reply.replies && typeof reply.replies === 'object') {
          collectReplies(reply.replies as Record<string, ForumPost>, postTitle);
        }
      });
    };

    if (snapshot.exists()) {
      snapshot.forEach((childSnapshot) => {
        const post = childSnapshot.val() as ForumPost;
        if (post.replies && typeof post.replies === 'object') {
          collectReplies(post.replies as Record<string, ForumPost>, post.title);
        }
      });
    }

    return replies.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    console.error('Error getting user forum replies:', error);
    throw error;
  }
};

// Get top-rated items using Bayesian weighted rating:
// WR = (v / (v + m)) * R + (m / (v + m)) * C
// v = item vote count, m = mean vote count across all items, C = global mean rating
export const getTopRatedItems = async (limit: number = 100): Promise<(DatabaseItem & { stats: ItemStats; weightedRating: number })[]> => {
  const itemsWithStats = await getItemsWithStats();
  const rated = itemsWithStats.filter(item => item.stats.totalRatings > 0);
  if (rated.length === 0) return [];

  const C = rated.reduce((sum, i) => sum + i.stats.averageRating, 0) / rated.length;
  const m = rated.reduce((sum, i) => sum + i.stats.totalRatings, 0) / rated.length;

  return rated
    .map(item => {
      const v = item.stats.totalRatings;
      const R = item.stats.averageRating;
      const weightedRating = (v / (v + m)) * R + (m / (v + m)) * C;
      return { ...item, weightedRating };
    })
    .sort((a, b) => b.weightedRating - a.weightedRating)
    .slice(0, limit);
};

// Get most-reviewed items (items with most ratings)
export const getMostReviewedItems = async (limit: number = 10): Promise<(DatabaseItem & { stats: ItemStats })[]> => {
  const itemsWithStats = await getItemsWithStats();

  // Sort by total ratings count
  const mostReviewedItems = itemsWithStats
    .filter(item => item.stats.totalRatings > 0)
    .sort((a, b) => b.stats.totalRatings - a.stats.totalRatings)
    .slice(0, limit);

  return mostReviewedItems;
};


// Create or update user profile in /users
export const createOrUpdateUserProfile = async (
  userId: string,
  profileData: {
    email: string;
    name: string;
    photoURL?: string;
    profileDescription?: string;
  }
): Promise<void> => {
  try {
    const userRef = ref(database, `users/${userId}`);
    const snapshot = await get(userRef);

    const now = Date.now();

    if (snapshot.exists()) {
      // Update existing profile
      const existingProfile = snapshot.val() as UserProfile;
      const updatedProfile: UserProfile = {
        ...existingProfile,
        ...profileData,
        updatedAt: now,
      };
      await set(userRef, removeUndefinedValues(updatedProfile));
      console.log('✅ User profile updated successfully:', userId);
    } else {
      // Create new profile
      const newProfile: UserProfile = {
        id: userId,
        email: profileData.email,
        name: profileData.name,
        photoURL: profileData.photoURL,
        profileDescription: profileData.profileDescription,
        createdAt: now,
        updatedAt: now,
      };
      await set(userRef, removeUndefinedValues(newProfile));
      console.log('User profile created successfully:', userId);
    }
  } catch (error) {
    console.error('Error creating/updating user profile:', error);
    throw error;
  }
};

export const updatePrivacySettings = async (userId: string, settings: Partial<PrivacySettings>): Promise<void> => {
  const privacyRef = ref(database, `users/${userId}/privacySettings`);
  await update(privacyRef, settings);
};

// Get user profile by ID
export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  try {
    const userRef = ref(database, `users/${userId}`);
    const snapshot = await get(userRef);

    if (snapshot.exists()) {
      return snapshot.val() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
};
// ─── Follows ──────────────────────────────────────────────────────────────────

export const followUser = async (followerId: string, followeeId: string): Promise<void> => {
  const now = Date.now();
  await Promise.all([
    set(ref(database, `follows/${followerId}/following/${followeeId}`), { timestamp: now }),
    set(ref(database, `follows/${followeeId}/followers/${followerId}`), { timestamp: now }),
  ]);
};

export const unfollowUser = async (followerId: string, followeeId: string): Promise<void> => {
  await Promise.all([
    remove(ref(database, `follows/${followerId}/following/${followeeId}`)),
    remove(ref(database, `follows/${followeeId}/followers/${followerId}`)),
  ]);
};

export const isFollowing = async (followerId: string, followeeId: string): Promise<boolean> => {
  const snap = await get(ref(database, `follows/${followerId}/following/${followeeId}`));
  return snap.exists();
};

export const getFollowingIds = async (userId: string): Promise<string[]> => {
  const snap = await get(ref(database, `follows/${userId}/following`));
  return snap.exists() ? Object.keys(snap.val()) : [];
};

export const getFollowerCount = async (userId: string): Promise<number> => {
  const snap = await get(ref(database, `follows/${userId}/followers`));
  return snap.exists() ? Object.keys(snap.val()).length : 0;
};

export const getFollowingCount = async (userId: string): Promise<number> => {
  const snap = await get(ref(database, `follows/${userId}/following`));
  return snap.exists() ? Object.keys(snap.val()).length : 0;
};

// Latest ratings from users the current user follows
export const getFollowingFeed = async (userId: string, limit = 20, since = 0): Promise<Rating[]> => {
  const followingIds = await getFollowingIds(userId);
  if (followingIds.length === 0) return [];
  const snap = await get(ref(database, 'ratings'));
  if (!snap.exists()) return [];
  const all: Rating[] = [];
  snap.forEach((child) => {
    const r: Rating = { ...child.val(), id: child.key! };
    if (followingIds.includes(r.userId) && (since === 0 || r.timestamp >= since)) all.push(r);
  });
  return all.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
};

// ─── Helpful votes ────────────────────────────────────────────────────────────

export const addHelpfulVote = async (ratingId: string, userId: string): Promise<void> => {
  await set(ref(database, `ratings/${ratingId}/helpfulVotes/${userId}`), true);
};

export const removeHelpfulVote = async (ratingId: string, userId: string): Promise<void> => {
  await remove(ref(database, `ratings/${ratingId}/helpfulVotes/${userId}`));
};

export const addReviewLike = async (ratingId: string, userId: string): Promise<void> => {
  await remove(ref(database, `ratings/${ratingId}/reviewDislikes/${userId}`));
  await set(ref(database, `ratings/${ratingId}/reviewLikes/${userId}`), true);
};

export const removeReviewLike = async (ratingId: string, userId: string): Promise<void> => {
  await remove(ref(database, `ratings/${ratingId}/reviewLikes/${userId}`));
};

export const addReviewDislike = async (ratingId: string, userId: string): Promise<void> => {
  await remove(ref(database, `ratings/${ratingId}/reviewLikes/${userId}`));
  await set(ref(database, `ratings/${ratingId}/reviewDislikes/${userId}`), true);
};

export const removeReviewDislike = async (ratingId: string, userId: string): Promise<void> => {
  await remove(ref(database, `ratings/${ratingId}/reviewDislikes/${userId}`));
};

// ─── Watchlist ────────────────────────────────────────────────────────────────

export interface WatchlistItem {
  pageid: number;
  title: string;
  description: string;
  thumbnail?: string;
  addedAt: number;
}

export const addToWatchlist = async (
  userId: string,
  item: Omit<WatchlistItem, 'addedAt'>
): Promise<void> => {
  await set(ref(database, `watchlists/${userId}/${item.pageid}`), {
    ...removeUndefinedValues(item),
    addedAt: Date.now(),
  });
};

export const removeFromWatchlist = async (userId: string, pageid: number): Promise<void> => {
  await remove(ref(database, `watchlists/${userId}/${pageid}`));
};

export const isInWatchlist = async (userId: string, pageid: number): Promise<boolean> => {
  const snap = await get(ref(database, `watchlists/${userId}/${pageid}`));
  return snap.exists();
};

export const getWatchlist = async (userId: string): Promise<WatchlistItem[]> => {
  const snap = await get(ref(database, `watchlists/${userId}`));
  if (!snap.exists()) return [];
  return Object.values(snap.val() as Record<string, WatchlistItem>).sort(
    (a, b) => b.addedAt - a.addedAt
  );
};

// ─── Lists ────────────────────────────────────────────────────────────────────

export interface UserListItem {
  pageid: number;
  title: string;
  description: string;
  thumbnail?: string;
  addedAt: number;
}

export interface UserList {
  id: string;
  userId: string;
  userName: string;
  title: string;
  description?: string;
  category?: string;
  isPublic?: boolean;
  createdAt: number;
  updatedAt: number;
  items: Record<string, UserListItem>;
}

export const createList = async (
  userId: string,
  userName: string,
  title: string,
  description?: string,
  category?: string,
  isPublic?: boolean
): Promise<string> => {
  const listsRef = ref(database, 'lists');
  const newRef = push(listsRef);
  const now = Date.now();
  const list: UserList = {
    id: newRef.key!,
    userId,
    userName,
    title,
    description,
    category,
    isPublic: isPublic ?? false,
    createdAt: now,
    updatedAt: now,
    items: {},
  };
  await set(newRef, removeUndefinedValues(list));
  return newRef.key!;
};

export const updateList = async (
  listId: string,
  userId: string,
  updates: Partial<Pick<UserList, 'title' | 'description' | 'category' | 'isPublic'>>
): Promise<void> => {
  const snap = await get(ref(database, `lists/${listId}`));
  if (!snap.exists()) throw new Error('List not found');
  const list = snap.val() as UserList;
  if (list.userId !== userId) throw new Error('Not your list');
  await update(ref(database, `lists/${listId}`), { ...removeUndefinedValues(updates), updatedAt: Date.now() });
};

export const getPublicListsByUser = async (userId: string): Promise<UserList[]> => {
  const snap = await get(ref(database, 'lists'));
  if (!snap.exists()) return [];
  return Object.values(snap.val() as Record<string, UserList>)
    .filter((l) => l.userId === userId && l.isPublic)
    .sort((a, b) => b.updatedAt - a.updatedAt);
};

export const deleteList = async (listId: string, userId: string): Promise<void> => {
  const snap = await get(ref(database, `lists/${listId}`));
  if (!snap.exists()) throw new Error('List not found');
  const list = snap.val() as UserList;
  if (list.userId !== userId) throw new Error('Not your list');
  await remove(ref(database, `lists/${listId}`));
};

export const addItemToList = async (
  listId: string,
  item: Omit<UserListItem, 'addedAt'>
): Promise<void> => {
  await set(ref(database, `lists/${listId}/items/${item.pageid}`), {
    ...removeUndefinedValues(item),
    addedAt: Date.now(),
  });
  await update(ref(database, `lists/${listId}`), { updatedAt: Date.now() });
};

export const removeItemFromList = async (listId: string, pageid: number): Promise<void> => {
  await remove(ref(database, `lists/${listId}/items/${pageid}`));
  await update(ref(database, `lists/${listId}`), { updatedAt: Date.now() });
};

export const getList = async (listId: string): Promise<UserList | null> => {
  const snap = await get(ref(database, `lists/${listId}`));
  return snap.exists() ? (snap.val() as UserList) : null;
};

export const getUserLists = async (userId: string): Promise<UserList[]> => {
  const snap = await get(ref(database, 'lists'));
  if (!snap.exists()) return [];
  return Object.values(snap.val() as Record<string, UserList>)
    .filter((l) => l.userId === userId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
};

export const getAllLists = async (): Promise<UserList[]> => {
  const snap = await get(ref(database, 'lists'));
  if (!snap.exists()) return [];
  return Object.values(snap.val() as Record<string, UserList>)
    .filter((l) => l.isPublic)
    .sort((a, b) => b.updatedAt - a.updatedAt);
};

// ─── Top-in-period queries ────────────────────────────────────────────────────

export const getTopRatedItemsInPeriod = async (
  limit: number = 10,
  since: number = 0
): Promise<(DatabaseItem & { stats: ItemStats; weightedRating: number })[]> => {
  const snap = await get(ref(database, 'ratings'));
  if (!snap.exists()) return [];

  const byItem: Record<string, { sum: number; count: number }> = {};
  snap.forEach((child) => {
    const r: Rating = child.val();
    if (since === 0 || r.timestamp >= since) {
      if (!byItem[r.itemId]) byItem[r.itemId] = { sum: 0, count: 0 };
      byItem[r.itemId].sum += r.rating;
      byItem[r.itemId].count += 1;
    }
  });

  const entries = Object.entries(byItem);
  if (entries.length === 0) return [];

  const itemStats = entries.map(([itemId, { sum, count }]) => ({
    itemId,
    totalRatings: count,
    averageRating: sum / count,
  }));

  const C = itemStats.reduce((s, i) => s + i.averageRating, 0) / itemStats.length;
  const m = itemStats.reduce((s, i) => s + i.totalRatings, 0) / itemStats.length;

  const sorted = itemStats
    .map(({ itemId, totalRatings, averageRating }) => {
      const v = totalRatings;
      const R = averageRating;
      return { itemId, totalRatings, averageRating, weightedRating: (v / (v + m)) * R + (m / (v + m)) * C };
    })
    .sort((a, b) => b.weightedRating - a.weightedRating)
    .slice(0, limit);

  const results = await Promise.all(
    sorted.map(async ({ itemId, totalRatings, averageRating, weightedRating }) => {
      const pageid = parseInt(itemId, 10);
      const item = isNaN(pageid) ? null : await getItemByPageId(pageid);
      if (!item) return null;
      return { ...item, stats: { averageRating, totalRatings, ratings: {} } as ItemStats, weightedRating };
    })
  );

  return results.filter(Boolean) as (DatabaseItem & { stats: ItemStats; weightedRating: number })[];
};

export const getTopReviewsInPeriod = async (
  limit: number = 8,
  since: number = 0
): Promise<Rating[]> => {
  const snap = await get(ref(database, 'ratings'));
  if (!snap.exists()) return [];
  const ratings: Rating[] = [];
  snap.forEach((child) => {
    const r: Rating = { ...child.val(), id: child.key! };
    if (r.review && (since === 0 || r.timestamp >= since)) ratings.push(r);
  });
  const likeRatio = (r: Rating) => {
    const likes = Object.keys(r.reviewLikes || {}).length;
    const dislikes = Object.keys(r.reviewDislikes || {}).length;
    return (likes + 1) / (likes + dislikes + 2); // Laplace-smoothed ratio
  };
  return ratings
    .sort((a, b) => {
      const diff = likeRatio(b) - likeRatio(a);
      if (Math.abs(diff) > 0.001) return diff;
      if (b.rating !== a.rating) return b.rating - a.rating;
      return b.timestamp - a.timestamp;
    })
    .slice(0, limit);
};

export const getTopForumsInPeriod = async (
  limit: number = 5,
  since: number = 0
): Promise<ForumPost[]> => {
  const snap = await get(ref(database, 'forums'));
  if (!snap.exists()) return [];
  const posts: ForumPost[] = [];
  snap.forEach((child) => {
    const post = child.val() as ForumPost;
    if (!post.isReply && (since === 0 || post.createdAt >= since)) {
      posts.push({ ...post, id: child.key! });
    }
  });
  const score = (p: ForumPost) =>
    (p.likes || 0) + Object.keys(p.replies || {}).length * 0.5;
  return posts
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
};

// ─── Trending ─────────────────────────────────────────────────────────────────

export const getTrendingItems = async (
  days = 7,
  limit = 10
): Promise<(DatabaseItem & { stats: ItemStats; recentCount: number })[]> => {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const snap = await get(ref(database, 'ratings'));
  if (!snap.exists()) return [];

  const countByItemId: Record<string, number> = {};
  snap.forEach((child) => {
    const r: Rating = child.val();
    if (r.timestamp >= cutoff) {
      countByItemId[r.itemId] = (countByItemId[r.itemId] || 0) + 1;
    }
  });

  const sorted = Object.entries(countByItemId)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit);

  const results = await Promise.all(
    sorted.map(async ([itemId, recentCount]) => {
      const pageid = parseInt(itemId, 10);
      const item = isNaN(pageid) ? null : await getItemByPageId(pageid);
      if (!item) return null;
      const stats = await getItemStats(itemId);
      return { ...item, stats, recentCount };
    })
  );

  return results.filter(Boolean) as (DatabaseItem & { stats: ItemStats; recentCount: number })[];
};

// ─── Personalized recommendations ─────────────────────────────────────────────

// Helper: top-rated items the user hasn't rated yet
const getTopUnratedItems = async (
  ratedItemIds: Set<string>,
  limit: number
): Promise<(DatabaseItem & { stats: ItemStats })[]> => {
  const snap = await get(ref(database, 'ratings'));
  if (!snap.exists()) return [];

  const byItem: Record<string, { sum: number; count: number }> = {};
  snap.forEach((child) => {
    const r: Rating = child.val();
    if (!ratedItemIds.has(r.itemId)) {
      if (!byItem[r.itemId]) byItem[r.itemId] = { sum: 0, count: 0 };
      byItem[r.itemId].sum += r.rating;
      byItem[r.itemId].count += 1;
    }
  });

  const sorted = Object.entries(byItem)
    .map(([itemId, { sum, count }]) => ({ itemId, avg: sum / count, count }))
    .sort((a, b) => b.avg - a.avg || b.count - a.count)
    .slice(0, limit * 2);

  const results = await Promise.all(
    sorted.map(async ({ itemId, avg, count }) => {
      const pageid = parseInt(itemId, 10);
      const item = isNaN(pageid) ? null : await getItemByPageId(pageid);
      if (!item) return null;
      return { ...item, stats: { averageRating: avg, totalRatings: count, ratings: {} } as ItemStats };
    })
  );
  return results.filter(Boolean).slice(0, limit) as (DatabaseItem & { stats: ItemStats })[];
};

export const getRecommendations = async (
  userId: string,
  limit = 6
): Promise<(DatabaseItem & { stats: ItemStats })[]> => {
  const userRatings = await getUserRatings(userId);
  const ratedItemIds = new Set(userRatings.map((r) => r.itemId));
  const likedItemIds = new Set(userRatings.filter((r) => r.rating >= 3.5).map((r) => r.itemId));

  // Fall back to top unrated if user has no ratings
  if (likedItemIds.size === 0) return getTopUnratedItems(ratedItemIds, limit);

  // Collaborative filtering: find users who liked the same items
  const allSnap = await get(ref(database, 'ratings'));
  if (!allSnap.exists()) return getTopUnratedItems(ratedItemIds, limit);

  const similarUserWeight: Record<string, number> = {};
  allSnap.forEach((child) => {
    const r: Rating = child.val();
    if (r.userId !== userId && r.rating >= 3.5 && likedItemIds.has(r.itemId)) {
      similarUserWeight[r.userId] = (similarUserWeight[r.userId] || 0) + 1;
    }
  });

  // Score candidate items by how many similar users liked them
  const candidateScore: Record<string, number> = {};
  allSnap.forEach((child) => {
    const r: Rating = child.val();
    const weight = similarUserWeight[r.userId];
    if (r.userId !== userId && r.rating >= 3.5 && !ratedItemIds.has(r.itemId) && weight) {
      candidateScore[r.itemId] = (candidateScore[r.itemId] || 0) + weight;
    }
  });

  const topCandidates = Object.entries(candidateScore)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit * 2)
    .map(([itemId]) => itemId);

  // Fall back if collaborative filtering found nothing
  if (topCandidates.length === 0) return getTopUnratedItems(ratedItemIds, limit);

  const results = await Promise.all(
    topCandidates.map(async (itemId) => {
      const pageid = parseInt(itemId, 10);
      const item = isNaN(pageid) ? null : await getItemByPageId(pageid);
      if (!item) return null;
      const stats = await getItemStats(itemId);
      return { ...item, stats };
    })
  );

  const filtered = results.filter(Boolean).slice(0, limit) as (DatabaseItem & { stats: ItemStats })[];

  // Pad with top unrated items if we didn't get enough
  if (filtered.length < limit) {
    const alreadyShown = new Set([...ratedItemIds, ...filtered.map((i) => i.pageid.toString())]);
    const extras = await getTopUnratedItems(alreadyShown, limit - filtered.length);
    return [...filtered, ...extras];
  }

  return filtered;
};

// Add or update rating (convenience function that handles both cases)
export const addOrUpdateRating = async (
  rating: Omit<Rating, 'id' | 'timestamp'>,
  item: {
    pageid: number;
    title: string;
    description: string;
    extract: string;
    thumbnail?: string;
  },
  userInfo?: {
    name?: string;
    email?: string;
  }
): Promise<{ ratingId: string; isUpdate: boolean }> => {
  try {
    // Check if user has already rated this item
    const existingRating = await getUserRatingForItem(rating.itemId, rating.userId);

    if (existingRating) {
      // Update existing rating
      const updateData: Partial<Omit<Rating, 'id' | 'userId' | 'itemId'>> = {
        rating: rating.rating,
        userName: userInfo?.name,
        userEmail: userInfo?.email
      };

      // Only include review if it's not undefined
      if (rating.review !== undefined) {
        updateData.review = rating.review;
      }

      await updateRating(existingRating.id!, updateData, rating.userId);

      return { ratingId: existingRating.id!, isUpdate: true };
    } else {
      // Add new rating
      const ratingId = await addRating(rating, item, userInfo);
      return { ratingId, isUpdate: false };
    }
  } catch (error) {
    console.error('❌ Error adding or updating rating:', error);
    throw error;
  }
};
