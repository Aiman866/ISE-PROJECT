// HTTP layer only. req.user is set by the central authentication middleware.

function createProfileController({ service }) {
  return {
    options(req, res) {
      res.json(service.getOptions());
    },

    async getMine(req, res) {
      const profile = await service.getOwnProfile(req.user.id);
      res.json({ profile });
    },

    async saveMine(req, res) {
      const profile = await service.saveOwnProfile(req.user, req.body);
      res.json({ profile });
    },

    async getMyPhoto(req, res) {
      const photo = await service.getOwnPhoto(req.user.id);
      res.set({ 'Content-Type': photo.contentType, 'Cache-Control': 'private, max-age=86400' });
      res.send(photo.data);
    },

    async setMyPhoto(req, res) {
      const profile = await service.setOwnPhoto(req.user.id, req.body?.photo);
      res.json({ profile });
    },

    async removeMyPhoto(req, res) {
      const profile = await service.removeOwnPhoto(req.user.id);
      res.json({ profile });
    },

    async getStudents(req, res) {
      const ids = String(req.query.ids ?? '').split(',').filter(Boolean);
      res.json({ profiles: await service.getPublicProfiles(req.user.id, ids) });
    },

    async getStudent(req, res) {
      const profile = await service.getPublicProfile(req.user.id, req.params.userId);
      res.json({ profile });
    },

    async getStudentPhoto(req, res) {
      const photo = await service.getPublicPhoto(req.user.id, req.params.userId);
      res.set({ 'Content-Type': photo.contentType, 'Cache-Control': 'private, max-age=86400' });
      res.send(photo.data);
    },
  };
}

module.exports = { createProfileController };
