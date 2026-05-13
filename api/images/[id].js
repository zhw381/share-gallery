const { list, del } = require('@vercel/blob');

// DELETE /api/images/:id  — delete an image by pathname
module.exports = async function handler(req, res) {
  if (req.method === 'DELETE') {
    try {
      const { id } = req.query;
      await del(id);
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ error: 'Delete failed: ' + err.message });
    }
  }

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    return res.status(204).end();
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
