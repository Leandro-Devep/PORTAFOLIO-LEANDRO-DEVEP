export const supabase = {
  from: () => ({
    select: () => ({
      eq: () => ({
        single: async () => ({ data: { id: 1, user_name: "Admin", content: "Welcome!", is_pinned: true, created_at: new Date().toISOString() }, error: null }),
        order: async () => ({ data: [
          { id: 2, user_name: "User 1", content: "Hello!", is_pinned: false, created_at: new Date().toISOString() },
          { id: 3, user_name: "User 2", content: "Hi there!", is_pinned: false, created_at: new Date().toISOString() }
        ], error: null })
      })
    })
  }),
  channel: () => ({
    on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) })
  }),
  storage: {
    from: () => ({
      upload: async () => ({ error: null }),
      getPublicUrl: () => ({ data: { publicUrl: "https://via.placeholder.com/150" } })
    })
  }
};
