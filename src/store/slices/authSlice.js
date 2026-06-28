import { createSlice } from '@reduxjs/toolkit';

// Simulated authenticated session. A real app hydrates this from a JWT / session
// endpoint. `role` drives the RBAC permission map in utils/rbac.js.
const initialState = {
  userId: 'u-1042',
  name: 'Dana Reyes',
  role: 'adjuster', // admin | adjuster | reviewer | readonly
  region: 'NA',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setRole(state, action) {
      state.role = action.payload;
    },
    setRegion(state, action) {
      state.region = action.payload;
    },
  },
});

export const { setRole, setRegion } = authSlice.actions;
export default authSlice.reducer;
