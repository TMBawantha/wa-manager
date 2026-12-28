export default {
  async fetch() {
    return Response.json({ error: "Demo only" }, { status: 410 });
  },
};
