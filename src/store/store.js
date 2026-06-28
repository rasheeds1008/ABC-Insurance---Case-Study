import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import recordsReducer from './slices/recordsSlice';
import documentsReducer from './slices/documentsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    records: recordsReducer,
    documents: documentsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      // Page descriptors and timestamps are plain data; defaults are fine.
      serializableCheck: true,
    }),
});
