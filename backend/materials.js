// Master Materials List for Construction Materials
const MATERIALS_CATALOG = [
  // 1. Concrete & Masonry
  { id: 1, category: 'Concrete & Masonry', name: 'Ready-mix concrete', unit: 'm³' },
  { id: 2, category: 'Concrete & Masonry', name: 'Cement', unit: 'bag' },
  { id: 3, category: 'Concrete & Masonry', name: 'Cement', unit: 'tonne' },
  { id: 4, category: 'Concrete & Masonry', name: 'Sand', unit: 'm³' },
  { id: 5, category: 'Concrete & Masonry', name: 'Sand', unit: 'tonne' },
  { id: 6, category: 'Concrete & Masonry', name: 'Aggregate (crushed stone)', unit: 'm³' },
  { id: 7, category: 'Concrete & Masonry', name: 'Aggregate (crushed stone)', unit: 'tonne' },
  { id: 8, category: 'Concrete & Masonry', name: 'Bricks (common clay bricks)', unit: 'unit' },
  { id: 9, category: 'Concrete & Masonry', name: 'Bricks (common clay bricks)', unit: '1000 nos' },
  { id: 10, category: 'Concrete & Masonry', name: 'Concrete blocks (hollow block)', unit: 'unit' },
  { id: 11, category: 'Concrete & Masonry', name: 'Precast concrete panel', unit: 'm²' },
  { id: 12, category: 'Concrete & Masonry', name: 'Precast concrete panel', unit: 'piece' },
  { id: 13, category: 'Concrete & Masonry', name: 'Reinforcement bars (rebar)', unit: 'kg' },
  { id: 14, category: 'Concrete & Masonry', name: 'Reinforcement bars (rebar)', unit: 'tonne' },
  { id: 15, category: 'Concrete & Masonry', name: 'Wire mesh (BRC mesh)', unit: 'm²' },
  { id: 16, category: 'Concrete & Masonry', name: 'Wire mesh (BRC mesh)', unit: 'sheet' },
  { id: 17, category: 'Concrete & Masonry', name: 'Mortar', unit: 'm³' },
  { id: 18, category: 'Concrete & Masonry', name: 'Mortar', unit: 'bag' },

  // 2. Metals
  { id: 19, category: 'Metals', name: 'Structural steel (H-beam, I-beam, RHS)', unit: 'kg' },
  { id: 20, category: 'Metals', name: 'Structural steel (H-beam, I-beam, RHS)', unit: 'tonne' },
  { id: 21, category: 'Metals', name: 'Steel plate', unit: 'm²' },
  { id: 22, category: 'Metals', name: 'Steel plate', unit: 'kg' },
  { id: 23, category: 'Metals', name: 'Metal decking', unit: 'm²' },
  { id: 24, category: 'Metals', name: 'Aluminium sections', unit: 'm' },
  { id: 25, category: 'Metals', name: 'Aluminium sections', unit: 'kg' },
  { id: 26, category: 'Metals', name: 'Galvanised iron (GI) piping', unit: 'm' },

  // 3. Timber
  { id: 27, category: 'Timber', name: 'Timber beam / hardwood', unit: 'm³' },
  { id: 28, category: 'Timber', name: 'Timber beam / hardwood', unit: 'm' },
  { id: 29, category: 'Timber', name: 'Plywood', unit: 'm²' },
  { id: 30, category: 'Timber', name: 'Plywood', unit: 'sheet' },
  { id: 31, category: 'Timber', name: 'Timber formwork', unit: 'm²' },
  { id: 32, category: 'Timber', name: 'Timber door frame', unit: 'unit' },

  // 4. Roofing & Cladding
  { id: 33, category: 'Roofing & Cladding', name: 'Roof tiles (clay or concrete)', unit: 'm²' },
  { id: 34, category: 'Roofing & Cladding', name: 'Roof tiles (clay or concrete)', unit: 'piece' },
  { id: 35, category: 'Roofing & Cladding', name: 'Metal roofing sheet', unit: 'm²' },
  { id: 36, category: 'Roofing & Cladding', name: 'Aluminium composite panel (ACP)', unit: 'm²' },
  { id: 37, category: 'Roofing & Cladding', name: 'Wall cladding (UPVC / cement board)', unit: 'm²' },

  // 5. Finishing Materials
  { id: 38, category: 'Finishing Materials', name: 'Ceramic floor tiles', unit: 'm²' },
  { id: 39, category: 'Finishing Materials', name: 'Porcelain tiles', unit: 'm²' },
  { id: 40, category: 'Finishing Materials', name: 'Marble / granite', unit: 'm²' },
  { id: 41, category: 'Finishing Materials', name: 'Plaster ceiling (gypsum board)', unit: 'm²' },
  { id: 42, category: 'Finishing Materials', name: 'Skim coat / plaster', unit: 'm²' },
  { id: 43, category: 'Finishing Materials', name: 'Paint (internal/external)', unit: 'litre' },
  { id: 44, category: 'Finishing Materials', name: 'Paint (internal/external)', unit: 'm²' },
  { id: 45, category: 'Finishing Materials', name: 'Wallpaper', unit: 'm²' },
  { id: 46, category: 'Finishing Materials', name: 'Wallpaper', unit: 'roll' },

  // 6. Doors, Windows & Glass
  { id: 47, category: 'Doors, Windows & Glass', name: 'Aluminium windows', unit: 'm²' },
  { id: 48, category: 'Doors, Windows & Glass', name: 'Aluminium windows', unit: 'unit' },
  { id: 49, category: 'Doors, Windows & Glass', name: 'Glass panel', unit: 'm²' },
  { id: 50, category: 'Doors, Windows & Glass', name: 'Timber door', unit: 'unit' },
  { id: 51, category: 'Doors, Windows & Glass', name: 'Fire-rated door', unit: 'unit' },

  // 7. Plumbing Materials
  { id: 52, category: 'Plumbing Materials', name: 'PVC pipe', unit: 'm' },
  { id: 53, category: 'Plumbing Materials', name: 'PPR pipe', unit: 'm' },
  { id: 54, category: 'Plumbing Materials', name: 'Sanitary fittings (WC, basin, taps)', unit: 'unit' },
  { id: 55, category: 'Plumbing Materials', name: 'Water tank (poly / stainless)', unit: 'unit' },

  // 8. Electrical Materials
  { id: 56, category: 'Electrical Materials', name: 'Cables & wiring', unit: 'm' },
  { id: 57, category: 'Electrical Materials', name: 'Conduits (PVC/metal)', unit: 'm' },
  { id: 58, category: 'Electrical Materials', name: 'Distribution board (DB box)', unit: 'unit' },
  { id: 59, category: 'Electrical Materials', name: 'Switches & sockets', unit: 'unit' },
  { id: 60, category: 'Electrical Materials', name: 'LED light fittings', unit: 'unit' },

  // 9. Mechanical (HVAC)
  { id: 61, category: 'Mechanical (HVAC)', name: 'Ducting (GI duct)', unit: 'm²' },
  { id: 62, category: 'Mechanical (HVAC)', name: 'Split unit air-conditioner', unit: 'unit' },
  { id: 63, category: 'Mechanical (HVAC)', name: 'Chilled water pipe', unit: 'm' },

  // 10. External Works
  { id: 64, category: 'External Works', name: 'Asphalt (premix)', unit: 'tonne' },
  { id: 65, category: 'External Works', name: 'Asphalt (premix)', unit: 'm²' },
  { id: 66, category: 'External Works', name: 'Concrete pavers (interlocking)', unit: 'm²' },
  { id: 67, category: 'External Works', name: 'Concrete pavers (interlocking)', unit: 'piece' },
  { id: 68, category: 'External Works', name: 'Chain link fencing', unit: 'm' },
  { id: 69, category: 'External Works', name: 'Chain link fencing', unit: 'm²' },
  { id: 70, category: 'External Works', name: 'Topsoil', unit: 'm³' }
];

// Get all categories
const getCategories = () => {
  const categories = [...new Set(MATERIALS_CATALOG.map(m => m.category))];
  return categories;
};

// Get materials by category
const getMaterialsByCategory = (category) => {
  return MATERIALS_CATALOG.filter(m => m.category === category);
};

// Get material by ID
const getMaterialById = (id) => {
  return MATERIALS_CATALOG.find(m => m.id === parseInt(id));
};

// Search materials
const searchMaterials = (query) => {
  const lowerQuery = query.toLowerCase();
  return MATERIALS_CATALOG.filter(m => 
    m.name.toLowerCase().includes(lowerQuery) || 
    m.category.toLowerCase().includes(lowerQuery)
  );
};

module.exports = {
  MATERIALS_CATALOG,
  getCategories,
  getMaterialsByCategory,
  getMaterialById,
  searchMaterials
};


