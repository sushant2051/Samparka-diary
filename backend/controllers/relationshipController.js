const { pgStore } = require('../config/pgStore');
const { localDB } = require('../config/localStore');
const { db }      = require('../config/firebase');

const USE_PG    = process.env.DB_TYPE === 'postgres';
const USE_LOCAL = process.env.SKIP_AUTH === 'true' && !USE_PG;
const store     = () => USE_PG ? pgStore : localDB;

const PREDEFINED = ['Dai','Didi','Mama','Kaka','Phupu','Bhai','Bahini','Hajurba','Hajurama','Saathi','साथी','आमा','बुबा'];

const addRelationship = async (req, res) => {
  try {
    const { relationshipName } = req.body;
    if (!relationshipName) return res.status(400).json({ message: 'relationshipName required' });
    const data = { userId: req.user.uid, relationshipName };
    if (USE_PG || USE_LOCAL) return res.status(201).json(await store().addRelationship(data));
    const ref = await db.collection('relationships').add({ ...data, createdAt: new Date().toISOString() });
    await ref.update({ id: ref.id });
    res.status(201).json({ ...data, id: ref.id });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const getRelationships = async (req, res) => {
  try {
    let custom;
    if (USE_PG || USE_LOCAL) { custom = await store().getRelationships(req.user.uid); }
    else {
      const snap = await db.collection('relationships').where('userId','==',req.user.uid).get();
      custom = snap.docs.map(d => d.data());
    }
    res.json({ predefined: PREDEFINED, custom });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

const deleteRelationship = async (req, res) => {
  try {
    if (USE_PG || USE_LOCAL) {
      const r = await store().getRelationship(req.params.id);
      if (!r || r.userId !== req.user.uid) return res.status(404).json({ message: 'Not found' });
      await store().deleteRelationship(req.params.id);
      return res.json({ message: 'Deleted' });
    }
    await db.collection('relationships').doc(req.params.id).delete();
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { addRelationship, getRelationships, deleteRelationship };
