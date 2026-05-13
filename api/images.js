const { put, list, del } = require('@vercel/blob');

// GET  /api/images  — list all images
// POST /api/images  — upload one or more images
module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const result = await list();
      const images = result.blobs.map(b => ({
        url: b.url,
        pathname: b.pathname,
        uploadedAt: b.uploadedAt,
        size: b.size,
      }));
      res.setHeader('Access-Control-Allow-Origin', '*');
      return res.json({ images });
    } catch (err) {
      return res.status(500).json({ error: 'Failed to list images' });
    }
  }

  if (req.method === 'POST') {
    try {
      const contentType = req.headers['content-type'] || '';
      if (!contentType.includes('multipart/form-data')) {
        // raw body upload (single file)
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', async () => {
          const buf = Buffer.concat(chunks);
          const filename = req.headers['x-filename'] || `image-${Date.now()}.png`;
          const blob = await put(filename, buf, {
            access: 'public',
            contentType: req.headers['x-content-type'] || 'image/png',
          });
          res.setHeader('Access-Control-Allow-Origin', '*');
          return res.json({ url: blob.url, pathname: blob.pathname });
        });
        return;
      }
      return res.status(400).json({ error: 'Use raw binary upload with X-Filename header' });
    } catch (err) {
      return res.status(500).json({ error: 'Upload failed: ' + err.message });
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
