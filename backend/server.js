const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { MATERIALS_CATALOG, getMaterialById } = require('./materials');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Initialize database
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'buyer',
    status TEXT DEFAULT 'approved',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Material requests table
  db.run(`CREATE TABLE IF NOT EXISTS material_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    item_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    approved_by INTEGER,
    rejection_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
  )`);
  
  // Add new columns for materials-based system (for existing databases)
  db.run(`ALTER TABLE material_requests ADD COLUMN rejection_reason TEXT`, (err) => {
    // Ignore error if column already exists
  });
  
  db.run(`ALTER TABLE material_requests ADD COLUMN material_id INTEGER`, (err) => {
    // Ignore error if column already exists
  });
  
  db.run(`ALTER TABLE material_requests ADD COLUMN price_per_unit REAL`, (err) => {
    // Ignore error if column already exists
  });
  
  db.run(`ALTER TABLE material_requests ADD COLUMN selected_supplier_id INTEGER`, (err) => {
    // Ignore error if column already exists
  });
  
  db.run(`ALTER TABLE material_requests ADD COLUMN total_price REAL`, (err) => {
    // Ignore error if column already exists
  });

  // Purchase orders table
  db.run(`CREATE TABLE IF NOT EXISTS purchase_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    po_number TEXT UNIQUE NOT NULL,
    supplier_id INTEGER,
    supplier_name TEXT NOT NULL,
    supplier_email TEXT,
    total_amount REAL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES material_requests(id),
    FOREIGN KEY (supplier_id) REFERENCES users(id)
  )`);
  
  // Add supplier_id column if it doesn't exist
  db.run(`ALTER TABLE purchase_orders ADD COLUMN supplier_id INTEGER`, (err) => {
    // Ignore error if column already exists
  });

  // Inventory table
  db.run(`CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    unit TEXT NOT NULL,
    category TEXT,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(item_name, unit)
  )`);

  // Supplier Inventory table - tracks what each supplier has with prices
  db.run(`CREATE TABLE IF NOT EXISTS supplier_inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER NOT NULL,
    material_id INTEGER NOT NULL,
    material_name TEXT NOT NULL,
    material_unit TEXT NOT NULL,
    category TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 0,
    price_per_unit REAL NOT NULL,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES users(id),
    UNIQUE(supplier_id, material_id)
  )`);

  // Delivery tracking table
  db.run(`CREATE TABLE IF NOT EXISTS deliveries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_order_id INTEGER NOT NULL,
    delivery_status TEXT NOT NULL DEFAULT 'pending',
    received_status TEXT DEFAULT 'pending',
    delivery_date DATETIME,
    received_date DATETIME,
    notes TEXT,
    tracking_number TEXT,
    estimated_delivery_date DATETIME,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id)
  )`);
  
  // Add received_status and received_date columns if they don't exist
  db.run(`ALTER TABLE deliveries ADD COLUMN received_status TEXT DEFAULT 'pending'`, (err) => {
    // Ignore error if column already exists
  });
  db.run(`ALTER TABLE deliveries ADD COLUMN received_date DATETIME`, (err) => {
    // Ignore error if column already exists
  });
  db.run(`ALTER TABLE deliveries ADD COLUMN tracking_number TEXT`, (err) => {
    // Ignore error if column already exists
  });
  db.run(`ALTER TABLE deliveries ADD COLUMN estimated_delivery_date DATETIME`, (err) => {
    // Ignore error if column already exists
  });

  // Supplier groups table
  db.run(`CREATE TABLE IF NOT EXISTS supplier_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Supplier group members table (many-to-many relationship)
  db.run(`CREATE TABLE IF NOT EXISTS supplier_group_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL,
    supplier_id INTEGER NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES supplier_groups(id) ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(group_id, supplier_id)
  )`);

  // Supplier reports table (buyers can report problematic suppliers)
  db.run(`CREATE TABLE IF NOT EXISTS supplier_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER NOT NULL,
    reporter_id INTEGER NOT NULL,
    purchase_order_id INTEGER,
    reason TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending',
    admin_message TEXT,
    supplier_response TEXT,
    compensation_amount REAL,
    resolved_by INTEGER,
    resolved_at DATETIME,
    resolution_notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES users(id),
    FOREIGN KEY (reporter_id) REFERENCES users(id),
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id),
    FOREIGN KEY (resolved_by) REFERENCES users(id)
  )`);
  
  // Add new columns to existing supplier_reports table
  db.run(`ALTER TABLE supplier_reports ADD COLUMN admin_message TEXT`, (err) => {
    // Ignore error if column already exists
  });
  db.run(`ALTER TABLE supplier_reports ADD COLUMN supplier_response TEXT`, (err) => {
    // Ignore error if column already exists
  });
  db.run(`ALTER TABLE supplier_reports ADD COLUMN compensation_amount REAL`, (err) => {
    // Ignore error if column already exists
  });

  // Add group_id column to users table if it doesn't exist
  db.run(`ALTER TABLE users ADD COLUMN supplier_group_id INTEGER`, (err) => {
    // Ignore error if column already exists
  });
  
  // Add role column to users table if it doesn't exist (migration for existing databases)
  // This only runs after the table is created, so we check if column exists
  setTimeout(() => {
    db.all("PRAGMA table_info(users)", (err, columns) => {
      if (err) {
        // Table might not exist yet, that's okay
        return;
      }
      const hasRoleColumn = columns && columns.some(col => col.name === 'role');
      if (!hasRoleColumn) {
        db.run(`ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'buyer'`, (alterErr) => {
          if (alterErr && !alterErr.message.includes('duplicate column') && !alterErr.message.includes('no such column')) {
            console.error('Error adding role column:', alterErr.message);
          }
        });
      }
      // Add status column for supplier approval
      const hasStatusColumn = columns && columns.some(col => col.name === 'status');
      if (!hasStatusColumn) {
        db.run(`ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'approved'`, (alterErr) => {
          if (alterErr && !alterErr.message.includes('duplicate column') && !alterErr.message.includes('no such column')) {
            console.error('Error adding status column:', alterErr.message);
          }
        });
      }
    });
  }, 100);

  // Create default admin user if not exists
  const defaultPassword = bcrypt.hashSync('admin123', 10);
  db.run(`INSERT OR IGNORE INTO users (username, email, password, role) 
    VALUES ('admin', 'admin@system.com', ?, 'admin')`, [defaultPassword], (err) => {
    if (err) {
      console.error('Error creating default admin user:', err);
    } else {
      console.log('Database initialized successfully');
    }
  });
});

// Middleware for authentication
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    
    // Get full user data from database to check status
    db.get('SELECT * FROM users WHERE id = ?', [decoded.id], (dbErr, user) => {
      if (dbErr) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!user) {
        return res.status(403).json({ error: 'User not found' });
      }
      
      // Check if supplier is approved
      if (user.role === 'supplier' && user.status !== 'approved') {
        return res.status(403).json({ 
          error: 'Your supplier account is pending admin approval. Please wait for approval before accessing the system.' 
        });
      }
      
      req.user = user;
      next();
    });
  });
};

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  const { username, email, password, role } = req.body;

  console.log('Registration attempt:', { username, email, role: role || 'not provided' });

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Validate role - only allow buyer or supplier, admin can only be created by existing admins
  const userRole = (role === 'buyer' || role === 'supplier') ? role : 'buyer';
  
  // Suppliers need admin approval, buyers are approved automatically
  const userStatus = userRole === 'supplier' ? 'pending' : 'approved';

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Use a promise wrapper for db.run to handle errors better
    db.run(
      'INSERT INTO users (username, email, password, role, status) VALUES (?, ?, ?, ?, ?)',
      [username, email, hashedPassword, userRole, userStatus],
      function(err) {
        if (err) {
          console.error('Registration database error:', err);
          console.error('Error code:', err.code);
          console.error('Error message:', err.message);
          if (err.message.includes('UNIQUE') || err.message.includes('unique')) {
            return res.status(400).json({ error: 'Username or email already exists' });
          }
          if (err.message.includes('no such column') || err.message.includes('role')) {
            return res.status(500).json({ error: 'Database schema error. Please restart the server to initialize the database properly.' });
          }
          return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        // For suppliers, don't create token - they need to wait for approval
        if (userRole === 'supplier') {
          return res.json({ 
            success: true,
            message: 'Registration successful. Please wait for admin approval. You will be redirected to login.',
            requiresApproval: true,
            role: userRole
          });
        }
        
        // For buyers, create token and log them in
        const token = jwt.sign({ id: this.lastID, username, email, role: userRole, status: userStatus }, JWT_SECRET);
        res.json({ 
          token, 
          user: { id: this.lastID, username, email, role: userRole, status: userStatus },
          message: 'Registration successful.'
        });
      }
    );
  } catch (error) {
    console.error('Registration catch error:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;

  db.get('SELECT * FROM users WHERE username = ? OR email = ?', [username, username], async (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if supplier account is approved
    if (user.role === 'supplier' && user.status !== 'approved') {
      if (user.status === 'pending') {
        return res.status(403).json({ 
          error: 'WAITING_APPROVAL',
          message: 'Your supplier account is waiting for admin approval. Please try again after admin approves your request.' 
        });
      } else if (user.status === 'rejected') {
        return res.status(403).json({ 
          error: 'REJECTED',
          message: 'Your supplier registration request has been rejected. Please register again.' 
        });
      } else {
        return res.status(403).json({ 
          error: 'WAITING_APPROVAL',
          message: 'Your supplier account is waiting for admin approval. Please try again after admin approves your request.' 
        });
      }
    }

    const token = jwt.sign({ id: user.id, username: user.username, email: user.email, role: user.role, status: user.status || 'approved' }, JWT_SECRET);
    res.json({ 
      token, 
      user: { 
        id: user.id,
        username: user.username, 
        email: user.email,
        role: user.role,
        status: user.status || 'approved'
      }
    });
  });
});

// Dashboard - Get statistics
app.get('/api/dashboard', authenticateToken, (req, res) => {
  const queries = {};

  // Stats based on user role
  if (req.user.role === 'buyer') {
    queries.pendingRequests = `SELECT COUNT(*) as count FROM material_requests WHERE user_id = ${req.user.id} AND status = 'pending'`;
    queries.acceptedRequests = `SELECT COUNT(*) as count FROM material_requests WHERE user_id = ${req.user.id} AND status = 'approved'`;
    queries.pendingDeliveries = `
      SELECT COUNT(*) as count FROM deliveries d
      JOIN purchase_orders po ON d.purchase_order_id = po.id
      JOIN material_requests mr ON po.request_id = mr.id
      WHERE mr.user_id = ${req.user.id} 
      AND d.delivery_status IN ('ready_to_ship', 'in_transit')
    `;
    queries.completedOrders = `
      SELECT COUNT(*) as count FROM purchase_orders po
      JOIN material_requests mr ON po.request_id = mr.id
      JOIN deliveries d ON d.purchase_order_id = po.id
      WHERE mr.user_id = ${req.user.id} AND d.delivery_status = 'delivered'
    `;
  } else if (req.user.role === 'admin') {
    queries.totalRequests = 'SELECT COUNT(*) as count FROM material_requests';
    queries.pendingRequests = "SELECT COUNT(*) as count FROM material_requests WHERE status = 'pending'";
    queries.approvedRequests = "SELECT COUNT(*) as count FROM material_requests WHERE status = 'approved'";
  }

  // Supplier-specific stats
  if (req.user.role === 'supplier') {
    queries.totalRequests = `SELECT COUNT(*) as count FROM material_requests WHERE selected_supplier_id = ${req.user.id}`;
    queries.pendingMaterialRequests = `SELECT COUNT(*) as count FROM material_requests WHERE selected_supplier_id = ${req.user.id} AND status = 'pending'`;
    queries.approvedRequests = `SELECT COUNT(*) as count FROM material_requests WHERE selected_supplier_id = ${req.user.id} AND status = 'approved'`;
  }

  // Inventory count (for suppliers only, not buyers)
  if (req.user.role === 'supplier') {
    queries.totalInventory = `SELECT COUNT(*) as count FROM supplier_inventory WHERE supplier_id = ${req.user.id}`;
  }

  // Pending deliveries (filtered by role)
  if (req.user.role === 'supplier') {
    queries.pendingDeliveries = `
      SELECT COUNT(*) as count FROM deliveries d
      JOIN purchase_orders po ON d.purchase_order_id = po.id
      WHERE d.delivery_status != 'delivered' AND po.supplier_id = ${req.user.id}
    `;
  } else if (req.user.role === 'admin') {
    // Admin sees all
    queries.pendingDeliveries = `SELECT COUNT(*) as count FROM deliveries WHERE delivery_status != 'delivered'`;
  }
  // Buyer's pending deliveries already set above in buyer-specific section

  // Add pending suppliers count for admin
  if (req.user.role === 'admin') {
    queries.pendingSuppliers = "SELECT COUNT(*) as count FROM users WHERE role = 'supplier' AND status = 'pending'";
    queries.totalSuppliers = "SELECT COUNT(*) as count FROM users WHERE role = 'supplier'";
    queries.approvedSuppliers = "SELECT COUNT(*) as count FROM users WHERE role = 'supplier' AND status = 'approved'";
    queries.supplierGroups = "SELECT COUNT(*) as count FROM supplier_groups";
    queries.pendingReports = "SELECT COUNT(*) as count FROM supplier_reports WHERE status = 'pending'";
    queries.totalReports = "SELECT COUNT(*) as count FROM supplier_reports";
    queries.problematicSuppliers = `
      SELECT COUNT(*) as count FROM (
        SELECT supplier_id 
        FROM supplier_reports 
        WHERE status = 'pending' 
        GROUP BY supplier_id 
        HAVING COUNT(*) >= 2
      )
    `;
    queries.inTransitItems = `
      SELECT COUNT(*) as count FROM deliveries 
      WHERE delivery_status IN ('ready_to_ship', 'in_transit')
    `;
  }

  const stats = {};
  let completed = 0;
  const total = Object.keys(queries).length;

  Object.keys(queries).forEach((key, index) => {
    db.get(queries[key], (err, row) => {
      if (err) {
        console.error(`Error fetching ${key}:`, err);
        stats[key] = 0;
      } else {
        stats[key] = row.count;
      }
      completed++;
      if (completed === total) {
        res.json(stats);
      }
    });
  });
});

// Material Request Routes
app.get('/api/requests', authenticateToken, (req, res) => {
  let query = `
    SELECT mr.*, u.username as requester_name,
           po.po_number, po.supplier_name, po.status as po_status,
           d.delivery_status, su.username as selected_supplier_name
    FROM material_requests mr
    LEFT JOIN users u ON mr.user_id = u.id
    LEFT JOIN purchase_orders po ON po.request_id = mr.id
    LEFT JOIN deliveries d ON d.purchase_order_id = po.id
    LEFT JOIN users su ON mr.selected_supplier_id = su.id
    WHERE 1=1
  `;
  
  // Suppliers only see requests assigned to them
  if (req.user.role === 'supplier') {
    query += ` AND mr.selected_supplier_id = ${req.user.id}`;
  }
  // Buyers only see their own requests
  else if (req.user.role === 'buyer') {
    query += ` AND mr.user_id = ${req.user.id}`;
  }
  
  query += ' ORDER BY mr.id DESC';
  
  db.all(query, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

app.post('/api/requests', authenticateToken, (req, res) => {
  const { material_id, quantity, description, supplier_id, price_per_unit } = req.body;

  if (!material_id || !quantity) {
    return res.status(400).json({ error: 'Material ID and quantity are required' });
  }

  const material = getMaterialById(material_id);
  if (!material) {
    return res.status(400).json({ error: 'Invalid material ID' });
  }

  const totalPrice = price_per_unit ? (quantity * price_per_unit) : null;

  db.run(
    `INSERT INTO material_requests (user_id, material_id, item_name, quantity, unit, description, selected_supplier_id, price_per_unit, total_price) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, material_id, material.name, quantity, material.unit, description || '', supplier_id || null, price_per_unit || null, totalPrice],
    function(err) {
      if (err) {
        console.error('Material request error:', err);
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json({ id: this.lastID, message: 'Material request created successfully' });
    }
  );
});

app.put('/api/requests/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { item_name, quantity, unit, description } = req.body;

  // First check if request exists and user owns it
  db.get('SELECT * FROM material_requests WHERE id = ?', [id], (err, request) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    // Only the creator can edit their request
    if (request.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own requests' });
    }

    // Only allow editing if status is pending or rejected
    if (request.status !== 'pending' && request.status !== 'rejected') {
      return res.status(400).json({ error: 'Cannot edit request that has been approved' });
    }

    if (!item_name || !quantity || !unit) {
      return res.status(400).json({ error: 'Item name, quantity, and unit are required' });
    }

    // Update request and reset status to pending if it was rejected
    const newStatus = request.status === 'rejected' ? 'pending' : request.status;
    
    db.run(
      'UPDATE material_requests SET item_name = ?, quantity = ?, unit = ?, description = ?, status = ?, rejection_reason = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [item_name, quantity, unit, description || '', newStatus, id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.json({ message: 'Request updated successfully' });
      }
    );
  });
});

app.delete('/api/requests/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  // First check if request exists and user owns it
  db.get('SELECT * FROM material_requests WHERE id = ?', [id], (err, request) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    // Only the creator can delete their request
    if (request.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own requests' });
    }

    // Only allow deleting if status is pending or rejected
    if (request.status !== 'pending' && request.status !== 'rejected') {
      return res.status(400).json({ error: 'Cannot delete request that has been approved' });
    }

    db.run('DELETE FROM material_requests WHERE id = ?', [id], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ message: 'Request deleted successfully' });
    });
  });
});

app.put('/api/requests/:id/approve', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { approved, rejection_reason } = req.body;

  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can approve requests' });
  }

  // Handle both boolean and string values
  const isApproved = approved === true || approved === 'true' || approved === 1 || approved === '1';

  if (isApproved) {
    // Approve request and generate purchase order
    db.run(
      'UPDATE material_requests SET status = ?, approved_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['approved', req.user.id, id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        // Generate purchase order
        db.get('SELECT * FROM material_requests WHERE id = ?', [id], (err, request) => {
          if (err || !request) {
            return res.status(500).json({ error: 'Request not found' });
          }

          const poNumber = `PO-${Date.now()}-${id}`;
          // Get supplier user if supplier_id is provided
          const supplierId = req.body.supplier_id ? parseInt(req.body.supplier_id) : null;
          let supplierName = req.body.supplier_name || 'Default Supplier';
          let supplierEmail = req.body.supplier_email || '';
          
          const createPurchaseOrder = (finalSupplierId, finalSupplierName, finalSupplierEmail) => {
            db.run(
              'INSERT INTO purchase_orders (request_id, po_number, supplier_id, supplier_name, supplier_email, total_amount) VALUES (?, ?, ?, ?, ?, ?)',
              [id, poNumber, finalSupplierId, finalSupplierName, finalSupplierEmail, req.body.total_amount || 0],
              function(err) {
                if (err) {
                  return res.status(500).json({ error: 'Failed to create purchase order' });
                }

                // Create delivery tracking entry
                db.run(
                  'INSERT INTO deliveries (purchase_order_id, delivery_status) VALUES (?, ?)',
                  [this.lastID, 'pending'],
                  (err) => {
                    if (err) {
                      console.error('Delivery tracking error:', err);
                    }
                  }
                );

                res.json({ message: 'Request approved and purchase order generated', po_number: poNumber });
              }
            );
          };
          
          if (supplierId) {
            // Get supplier user details (only approved suppliers)
            db.get('SELECT username, email FROM users WHERE id = ? AND role = ? AND status = ?', [supplierId, 'supplier', 'approved'], (err, supplier) => {
              if (!err && supplier) {
                createPurchaseOrder(supplierId, supplier.username, supplier.email || supplierEmail);
              } else {
                // Supplier not found, use manual entry
                createPurchaseOrder(supplierId, supplierName, supplierEmail);
              }
            });
          } else {
            // No supplier user selected, use manual entry
            createPurchaseOrder(null, supplierName, supplierEmail);
          }
        });
      }
    );
  } else {
    // Reject request with reason
    db.run(
      'UPDATE material_requests SET status = ?, rejection_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['rejected', rejection_reason || '', id],
      function(err) {
        if (err) {
          console.error('Error rejecting request:', err);
          return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        // Verify the update was successful
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Request not found or already processed' });
        }
        console.log(`Request ${id} rejected successfully. Rows affected: ${this.changes}`);
        res.json({ message: 'Request rejected' });
      }
    );
  }
});

// Purchase Order Routes
app.get('/api/purchase-orders', authenticateToken, (req, res) => {
  let query = `
    SELECT po.*, mr.item_name, mr.quantity, mr.unit, mr.user_id as buyer_id,
           u.username as buyer_name, d.delivery_status, d.delivery_date, d.received_status, d.received_date,
           d.tracking_number, d.estimated_delivery_date, d.notes as delivery_notes
    FROM purchase_orders po
    LEFT JOIN material_requests mr ON po.request_id = mr.id
    LEFT JOIN users u ON mr.user_id = u.id
    LEFT JOIN deliveries d ON d.purchase_order_id = po.id
    WHERE 1=1
  `;
  
  // Suppliers only see their own POs
  if (req.user.role === 'supplier') {
    query += ` AND po.supplier_id = ${req.user.id}`;
  }
  // Buyers only see their own POs
  else if (req.user.role === 'buyer') {
    query += ` AND mr.user_id = ${req.user.id}`;
  }
  // Admin sees all
  
  query += ' ORDER BY po.id DESC';
  
  db.all(query, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

app.put('/api/purchase-orders/:id/delivery', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { delivery_status, delivery_date, notes, tracking_number, estimated_delivery_date } = req.body;

  // Only suppliers and admins can modify delivery status
  if (req.user.role !== 'admin' && req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers and admins can modify delivery status' });
  }

  // Validate delivery status
  const validStatuses = ['pending', 'preparing', 'ready_to_ship', 'in_transit', 'delivered'];
  if (delivery_status && !validStatuses.includes(delivery_status)) {
    return res.status(400).json({ error: 'Invalid delivery status' });
  }

  // First, get the current delivery status and request details, including supplier_id
  db.get(
    `SELECT d.delivery_status, mr.item_name, mr.quantity, mr.unit, po.supplier_id
     FROM purchase_orders po 
     JOIN material_requests mr ON po.request_id = mr.id 
     LEFT JOIN deliveries d ON d.purchase_order_id = po.id 
     WHERE po.id = ?`,
    [id],
    (err, currentData) => {
      if (err || !currentData) {
        return res.status(500).json({ error: 'Purchase order or delivery not found' });
      }

      // Suppliers can only modify their own POs
      if (req.user.role === 'supplier' && currentData.supplier_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only modify your own purchase orders' });
      }

      const previousStatus = currentData.delivery_status;
      const request = {
        item_name: currentData.item_name,
        quantity: currentData.quantity,
        unit: currentData.unit
      };

      // Validate unit
      if (!request.unit || request.unit.trim() === '') {
        return res.status(500).json({ error: 'Invalid unit value in material request' });
      }

      const newStatus = delivery_status || previousStatus;
      const actualDeliveryDate = newStatus === 'delivered' ? (delivery_date || new Date().toISOString()) : null;

      // Update delivery record
      db.run(
        `UPDATE deliveries SET 
          delivery_status = ?, 
          delivery_date = ?, 
          notes = ?, 
          tracking_number = ?,
          estimated_delivery_date = ?,
          updated_at = CURRENT_TIMESTAMP 
        WHERE purchase_order_id = ?`,
        [
          newStatus, 
          actualDeliveryDate, 
          notes || null, 
          tracking_number || null,
          estimated_delivery_date || null,
          id
        ],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Database error: ' + err.message });
          }

          // Only add to inventory when status changes to 'delivered'
          if (newStatus === 'delivered' && previousStatus !== 'delivered') {
            console.log(`Adding to inventory: item=${request.item_name}, quantity=${request.quantity}, unit=${request.unit}`);
            
            db.run(
              `INSERT INTO inventory (item_name, quantity, unit, last_updated)
               VALUES (?, ?, ?, CURRENT_TIMESTAMP)
               ON CONFLICT(item_name, unit) DO UPDATE SET
               quantity = quantity + excluded.quantity,
               unit = excluded.unit,
               last_updated = CURRENT_TIMESTAMP`,
              [request.item_name, request.quantity, request.unit.trim()],
              function(err) {
                if (err) {
                  console.error('Inventory update error:', err);
                  return res.status(500).json({ error: 'Failed to update inventory: ' + err.message });
                }
                console.log(`Inventory added: ${this.changes} row(s) affected`);
                res.json({ message: 'Delivery status updated and inventory updated' });
              }
            );
          } else {
            res.json({ message: 'Delivery status updated successfully' });
          }
        }
      );
    }
  );
});

// Get suppliers list (for admin to manage)
app.get('/api/suppliers', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can view suppliers list' });
  }
  
  // Get all suppliers with their status, report counts, and group information
  db.all(`
    SELECT 
      u.id, 
      u.username, 
      u.email, 
      u.status, 
      u.created_at,
      COUNT(DISTINCT CASE WHEN sr.status = 'pending' THEN sr.id END) as pending_reports_count,
      COUNT(DISTINCT sr.id) as total_reports_count,
      GROUP_CONCAT(DISTINCT sg.group_name) as group_names,
      GROUP_CONCAT(DISTINCT sgm.group_id) as group_ids
    FROM users u
    LEFT JOIN supplier_reports sr ON u.id = sr.supplier_id
    LEFT JOIN supplier_group_members sgm ON u.id = sgm.supplier_id
    LEFT JOIN supplier_groups sg ON sgm.group_id = sg.id
    WHERE u.role = ?
    GROUP BY u.id
    ORDER BY u.status, u.username
  `, ['supplier'], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    // Process rows to convert comma-separated strings to arrays
    const processedRows = rows.map(row => ({
      ...row,
      group_names: row.group_names ? row.group_names.split(',') : [],
      group_ids: row.group_ids ? row.group_ids.split(',').map(id => parseInt(id)) : []
    }));
    res.json(processedRows);
  });
});

// Approve supplier (admin only)
app.put('/api/suppliers/:id/approve', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can approve suppliers' });
  }
  
  const { id } = req.params;
  
  db.run(
    'UPDATE users SET status = ? WHERE id = ? AND role = ?',
    ['approved', id, 'supplier'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Supplier not found' });
      }
      res.json({ message: 'Supplier approved successfully' });
    }
  );
});

// Reject supplier (admin only)
app.put('/api/suppliers/:id/reject', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can reject suppliers' });
  }
  
  const { id } = req.params;
  
  db.run(
    'UPDATE users SET status = ? WHERE id = ? AND role = ?',
    ['rejected', id, 'supplier'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Supplier not found' });
      }
      res.json({ message: 'Supplier rejected successfully' });
    }
  );
});

// Remove/Delete supplier (admin only)
app.delete('/api/suppliers/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can remove suppliers' });
  }
  
  const { id } = req.params;
  
  // Check if supplier has any items in transit or not yet delivered
  db.get(`
    SELECT COUNT(*) as count 
    FROM deliveries d
    JOIN purchase_orders po ON d.purchase_order_id = po.id
    WHERE po.supplier_id = ? 
    AND d.delivery_status IN ('pending', 'preparing', 'ready_to_ship', 'in_transit')
  `, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    
    if (result.count > 0) {
      return res.status(400).json({ 
        error: `Cannot remove supplier with ${result.count} item(s) in transit or pending delivery. Please wait until all deliveries are completed.` 
      });
    }
    
    // Also check for any active purchase orders
    db.get('SELECT COUNT(*) as count FROM purchase_orders WHERE supplier_id = ? AND status != ?', [id, 'completed'], (err, result) => {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      
      if (result.count > 0) {
        return res.status(400).json({ error: 'Cannot remove supplier with active purchase orders' });
      }
      
      db.run('DELETE FROM users WHERE id = ? AND role = ?', [id, 'supplier'], function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Supplier not found' });
        }
        res.json({ message: 'Supplier removed successfully' });
      });
    });
  });
});

// ========== SUPPLIER GROUPS ENDPOINTS ==========

// Get all supplier groups (admin only)
app.get('/api/supplier-groups', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can view supplier groups' });
  }

  db.all(`
    SELECT sg.*, 
           COUNT(sgm.supplier_id) as member_count
    FROM supplier_groups sg
    LEFT JOIN supplier_group_members sgm ON sg.id = sgm.group_id
    GROUP BY sg.id
    ORDER BY sg.group_name
  `, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows);
  });
});

// Create a new supplier group (admin only)
app.post('/api/supplier-groups', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can create supplier groups' });
  }

  const { group_name, description } = req.body;

  if (!group_name) {
    return res.status(400).json({ error: 'Group name is required' });
  }

  db.run(
    'INSERT INTO supplier_groups (group_name, description) VALUES (?, ?)',
    [group_name, description || ''],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json({ id: this.lastID, message: 'Supplier group created successfully' });
    }
  );
});

// Update a supplier group (admin only)
app.put('/api/supplier-groups/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can update supplier groups' });
  }

  const { id } = req.params;
  const { group_name, description } = req.body;

  if (!group_name) {
    return res.status(400).json({ error: 'Group name is required' });
  }

  db.run(
    'UPDATE supplier_groups SET group_name = ?, description = ? WHERE id = ?',
    [group_name, description || '', id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Group not found' });
      }
      res.json({ message: 'Supplier group updated successfully' });
    }
  );
});

// Delete a supplier group (admin only)
app.delete('/api/supplier-groups/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can delete supplier groups' });
  }

  const { id } = req.params;

  db.run('DELETE FROM supplier_groups WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    res.json({ message: 'Supplier group deleted successfully' });
  });
});

// Get members of a supplier group (admin only)
app.get('/api/supplier-groups/:id/members', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can view group members' });
  }

  const { id } = req.params;

  db.all(`
    SELECT u.id, u.username, u.email, u.status, sgm.added_at
    FROM supplier_group_members sgm
    JOIN users u ON sgm.supplier_id = u.id
    WHERE sgm.group_id = ?
    ORDER BY u.username
  `, [id], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows);
  });
});

// Add supplier to a group (admin only)
app.post('/api/supplier-groups/:id/members', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can add suppliers to groups' });
  }

  const { id } = req.params;
  const { supplier_id } = req.body;

  if (!supplier_id) {
    return res.status(400).json({ error: 'Supplier ID is required' });
  }

  db.run(
    'INSERT INTO supplier_group_members (group_id, supplier_id) VALUES (?, ?)',
    [id, supplier_id],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(400).json({ error: 'Supplier is already in this group' });
        }
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json({ message: 'Supplier added to group successfully' });
    }
  );
});

// Remove supplier from a group (admin only)
app.delete('/api/supplier-groups/:groupId/members/:supplierId', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can remove suppliers from groups' });
  }

  const { groupId, supplierId } = req.params;

  db.run(
    'DELETE FROM supplier_group_members WHERE group_id = ? AND supplier_id = ?',
    [groupId, supplierId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Member not found in this group' });
      }
      res.json({ message: 'Supplier removed from group successfully' });
    }
  );
});

// ========== SUPPLIER REPORTS ENDPOINTS ==========

// Get all supplier reports (admin only)
app.get('/api/supplier-reports', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can view supplier reports' });
  }

  db.all(`
    SELECT sr.*,
           s.username as supplier_name,
           r.username as reporter_name,
           po.po_number,
           res.username as resolved_by_name
    FROM supplier_reports sr
    JOIN users s ON sr.supplier_id = s.id
    JOIN users r ON sr.reporter_id = r.id
    LEFT JOIN purchase_orders po ON sr.purchase_order_id = po.id
    LEFT JOIN users res ON sr.resolved_by = res.id
    ORDER BY sr.created_at DESC
  `, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows);
  });
});

// Submit a report against a supplier (buyer only)
app.post('/api/supplier-reports', authenticateToken, (req, res) => {
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ error: 'Only buyers can submit supplier reports' });
  }

  const { supplier_id, purchase_order_id, reason, description } = req.body;

  if (!supplier_id || !reason) {
    return res.status(400).json({ error: 'Supplier ID and reason are required' });
  }

  db.run(
    'INSERT INTO supplier_reports (supplier_id, reporter_id, purchase_order_id, reason, description) VALUES (?, ?, ?, ?, ?)',
    [supplier_id, req.user.id, purchase_order_id || null, reason, description || ''],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json({ id: this.lastID, message: 'Report submitted successfully' });
    }
  );
});

// Admin sends inquiry to supplier about report
app.put('/api/supplier-reports/:id/inquiry', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can send inquiries' });
  }

  const { id } = req.params;
  const { admin_message } = req.body;

  if (!admin_message) {
    return res.status(400).json({ error: 'Admin message is required' });
  }

  db.run(
    'UPDATE supplier_reports SET admin_message = ? WHERE id = ?',
    [admin_message, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Report not found' });
      }
      res.json({ message: 'Inquiry sent to supplier successfully' });
    }
  );
});

// Supplier responds to report inquiry
app.put('/api/supplier-reports/:id/respond', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can respond to reports' });
  }

  const { id } = req.params;
  const { supplier_response } = req.body;

  if (!supplier_response) {
    return res.status(400).json({ error: 'Response is required' });
  }

  // Verify this report is about this supplier
  db.get('SELECT supplier_id FROM supplier_reports WHERE id = ?', [id], (err, report) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    if (report.supplier_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only respond to reports about your company' });
    }

    db.run(
      'UPDATE supplier_reports SET supplier_response = ? WHERE id = ?',
      [supplier_response, id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error: ' + err.message });
        }
        res.json({ message: 'Response submitted successfully' });
      }
    );
  });
});

// Resolve a supplier report (admin only)
app.put('/api/supplier-reports/:id/resolve', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can resolve reports' });
  }

  const { id } = req.params;
  const { resolution_notes, compensation_amount } = req.body;

  db.run(
    'UPDATE supplier_reports SET status = ?, resolved_by = ?, resolved_at = CURRENT_TIMESTAMP, resolution_notes = ?, compensation_amount = ? WHERE id = ?',
    ['resolved', req.user.id, resolution_notes || '', compensation_amount || 0, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Report not found' });
      }
      res.json({ message: 'Report resolved successfully' });
    }
  );
});

// Get reports for a specific supplier (admin only)
app.get('/api/suppliers/:id/reports', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can view supplier reports' });
  }

  const { id } = req.params;

  db.all(`
    SELECT sr.*,
           r.username as reporter_name,
           po.po_number,
           res.username as resolved_by_name
    FROM supplier_reports sr
    JOIN users r ON sr.reporter_id = r.id
    LEFT JOIN purchase_orders po ON sr.purchase_order_id = po.id
    LEFT JOIN users res ON sr.resolved_by = res.id
    WHERE sr.supplier_id = ?
    ORDER BY sr.created_at DESC
  `, [id], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows);
  });
});

// Get supplier's own reports (supplier only)
app.get('/api/my-reports', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can view their own reports' });
  }

  db.all(`
    SELECT sr.*,
           r.username as reporter_name,
           po.po_number,
           res.username as resolved_by_name
    FROM supplier_reports sr
    JOIN users r ON sr.reporter_id = r.id
    LEFT JOIN purchase_orders po ON sr.purchase_order_id = po.id
    LEFT JOIN users res ON sr.resolved_by = res.id
    WHERE sr.supplier_id = ?
    ORDER BY sr.created_at DESC
  `, [req.user.id], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error: ' + err.message });
    }
    res.json(rows);
  });
});

// Mark item as received (buyer only)
app.put('/api/purchase-orders/:id/receive', authenticateToken, (req, res) => {
  const { id } = req.params;
  
  if (req.user.role !== 'buyer') {
    return res.status(403).json({ error: 'Only buyers can mark items as received' });
  }

  // Check if PO belongs to this buyer
  db.get(
    `SELECT po.*, mr.user_id as buyer_id, d.delivery_status, d.id as delivery_id
     FROM purchase_orders po
     JOIN material_requests mr ON po.request_id = mr.id
     LEFT JOIN deliveries d ON d.purchase_order_id = po.id
     WHERE po.id = ?`,
    [id],
    (err, po) => {
      if (err) {
        console.error('Error fetching PO:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (!po) {
        return res.status(404).json({ error: 'Purchase order not found' });
      }

      if (po.buyer_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only mark your own orders as received' });
      }

      if (po.delivery_status !== 'delivered') {
        return res.status(400).json({ error: 'Item must be delivered before marking as received' });
      }

      if (!po.delivery_id) {
        return res.status(404).json({ error: 'Delivery record not found' });
      }

      db.run(
        'UPDATE deliveries SET received_status = ?, received_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['received', new Date().toISOString(), po.delivery_id],
        function(err) {
          if (err) {
            console.error('Error updating received status:', err);
            return res.status(500).json({ error: 'Database error' });
          }
          res.json({ message: 'Item marked as received' });
        }
      );
    }
  );
});

// Inventory Routes
app.get('/api/inventory', authenticateToken, (req, res) => {
  // Admin cannot see inventory
  if (req.user.role === 'admin') {
    return res.status(403).json({ error: 'Admins cannot view inventory' });
  }
  
  db.all('SELECT * FROM inventory ORDER BY id ASC', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

app.get('/api/inventory/:id', authenticateToken, (req, res) => {
  // Admin cannot see inventory
  if (req.user.role === 'admin') {
    return res.status(403).json({ error: 'Admins cannot view inventory' });
  }
  
  db.get('SELECT * FROM inventory WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json(row);
  });
});

// Update inventory quantity (supplier only)
app.put('/api/inventory/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can update inventory quantities' });
  }

  if (quantity === undefined || quantity < 0) {
    return res.status(400).json({ error: 'Valid quantity is required' });
  }

  db.run(
    'UPDATE inventory SET quantity = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ?',
    [quantity, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Inventory item not found' });
      }
      res.json({ message: 'Inventory quantity updated successfully' });
    }
  );
});

// Update inventory quantity (supplier only)
app.put('/api/inventory/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can update inventory quantities' });
  }

  if (quantity === undefined || quantity < 0) {
    return res.status(400).json({ error: 'Valid quantity is required' });
  }

  db.run(
    'UPDATE inventory SET quantity = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ?',
    [quantity, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Inventory item not found' });
      }
      res.json({ message: 'Inventory quantity updated successfully' });
    }
  );
});

// Reports Route
app.get('/api/reports', authenticateToken, (req, res) => {
  const { type, startDate, endDate } = req.query;

  // BUYER REPORTS
  if (type === 'my-requests' && req.user.role === 'buyer') {
    const summary = {
      totalRequests: 0,
      pendingRequests: 0,
      acceptedRequests: 0,
      rejectedRequests: 0,
      totalOrders: 0,
      pendingOrders: 0,
      shippingOrders: 0,
      deliveredOrders: 0,
      totalSpent: 0,
      avgOrderValue: 0
    };

    let completedQueries = 0;
    const totalQueries = 10;

    const checkComplete = () => {
      completedQueries++;
      if (completedQueries === totalQueries) {
        summary.avgOrderValue = summary.totalOrders > 0 ? summary.totalSpent / summary.totalOrders : 0;
        res.json(summary);
      }
    };

    db.get(`SELECT COUNT(*) as count FROM material_requests WHERE user_id = ${req.user.id}`, (err, row) => {
      if (!err) summary.totalRequests = row?.count || 0;
      checkComplete();
    });

    db.get(`SELECT COUNT(*) as count FROM material_requests WHERE user_id = ${req.user.id} AND status = 'pending'`, (err, row) => {
      if (!err) summary.pendingRequests = row?.count || 0;
      checkComplete();
    });

    db.get(`SELECT COUNT(*) as count FROM material_requests WHERE user_id = ${req.user.id} AND status = 'approved'`, (err, row) => {
      if (!err) summary.acceptedRequests = row?.count || 0;
      checkComplete();
    });

    db.get(`SELECT COUNT(*) as count FROM material_requests WHERE user_id = ${req.user.id} AND status = 'rejected'`, (err, row) => {
      if (!err) summary.rejectedRequests = row?.count || 0;
      checkComplete();
    });

    db.get(`
      SELECT COUNT(*) as count FROM purchase_orders po
      JOIN material_requests mr ON po.request_id = mr.id
      WHERE mr.user_id = ${req.user.id}
    `, (err, row) => {
      if (!err) summary.totalOrders = row?.count || 0;
      checkComplete();
    });

    db.get(`
      SELECT COUNT(*) as count FROM deliveries d
      JOIN purchase_orders po ON d.purchase_order_id = po.id
      JOIN material_requests mr ON po.request_id = mr.id
      WHERE mr.user_id = ${req.user.id} AND (d.delivery_status IS NULL OR d.delivery_status IN ('pending', 'preparing'))
    `, (err, row) => {
      if (!err) summary.pendingOrders = row?.count || 0;
      checkComplete();
    });

    db.get(`
      SELECT COUNT(*) as count FROM deliveries d
      JOIN purchase_orders po ON d.purchase_order_id = po.id
      JOIN material_requests mr ON po.request_id = mr.id
      WHERE mr.user_id = ${req.user.id} AND d.delivery_status IN ('ready_to_ship', 'in_transit')
    `, (err, row) => {
      if (!err) summary.shippingOrders = row?.count || 0;
      checkComplete();
    });

    db.get(`
      SELECT COUNT(*) as count FROM deliveries d
      JOIN purchase_orders po ON d.purchase_order_id = po.id
      JOIN material_requests mr ON po.request_id = mr.id
      WHERE mr.user_id = ${req.user.id} AND d.delivery_status = 'delivered'
    `, (err, row) => {
      if (!err) summary.deliveredOrders = row?.count || 0;
      checkComplete();
    });

    db.get(`
      SELECT SUM(po.total_amount) as total FROM purchase_orders po
      JOIN material_requests mr ON po.request_id = mr.id
      WHERE mr.user_id = ${req.user.id}
    `, (err, row) => {
      if (!err) summary.totalSpent = row?.total || 0;
      checkComplete();
    });

    // Dummy query to complete count
    db.get(`SELECT 1`, (err) => {
      checkComplete();
    });

    return;
  }

  // SUPPLIER REPORTS
  if (type === 'inventory-sales' && req.user.role === 'supplier') {
    const summary = {
      totalItems: 0,
      totalQuantity: 0,
      totalInventoryValue: 0,
      avgPricePerUnit: 0,
      totalSales: 0,
      totalRevenue: 0,
      pendingSales: 0,
      completedSales: 0,
      topMaterials: []
    };

    let completedQueries = 0;
    const totalQueries = 6;

    const checkComplete = () => {
      completedQueries++;
      if (completedQueries === totalQueries) {
        summary.avgPricePerUnit = summary.totalItems > 0 ? summary.totalInventoryValue / summary.totalQuantity : 0;
        res.json(summary);
      }
    };

    db.get(`SELECT COUNT(*) as count FROM supplier_inventory WHERE supplier_id = ${req.user.id}`, (err, row) => {
      if (!err) summary.totalItems = row?.count || 0;
      checkComplete();
    });

    db.get(`SELECT SUM(quantity) as total FROM supplier_inventory WHERE supplier_id = ${req.user.id}`, (err, row) => {
      if (!err) summary.totalQuantity = row?.total || 0;
      checkComplete();
    });

    db.get(`SELECT SUM(quantity * price_per_unit) as total FROM supplier_inventory WHERE supplier_id = ${req.user.id}`, (err, row) => {
      if (!err) summary.totalInventoryValue = row?.total || 0;
      checkComplete();
    });

    db.get(`
      SELECT COUNT(*) as count FROM purchase_orders WHERE supplier_id = ${req.user.id}
    `, (err, row) => {
      if (!err) summary.totalSales = row?.count || 0;
      checkComplete();
    });

    db.get(`
      SELECT SUM(total_amount) as total FROM purchase_orders WHERE supplier_id = ${req.user.id}
    `, (err, row) => {
      if (!err) summary.totalRevenue = row?.total || 0;
      checkComplete();
    });

    db.all(`
      SELECT * FROM supplier_inventory WHERE supplier_id = ${req.user.id} ORDER BY (quantity * price_per_unit) DESC LIMIT 10
    `, (err, rows) => {
      if (!err) summary.topMaterials = rows || [];
      checkComplete();
    });

    return;
  }

  // ADMIN REPORTS
  if (type === 'requests') {
    let query = `
      SELECT mr.*, u.username, po.po_number, d.delivery_status
      FROM material_requests mr
      LEFT JOIN users u ON mr.user_id = u.id
      LEFT JOIN purchase_orders po ON po.request_id = mr.id
      LEFT JOIN deliveries d ON d.purchase_order_id = po.id
      WHERE 1=1
    `;
    if (startDate) query += ` AND mr.created_at >= '${startDate}'`;
    if (endDate) query += ` AND mr.created_at <= '${endDate} 23:59:59'`;
    query += ' ORDER BY mr.id ASC';
    
    db.all(query, (err, rows) => {
      if (err) {
        console.error('Reports query error:', err);
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json(rows || []);
    });
  } else if (type === 'inventory') {
    db.all('SELECT * FROM inventory ORDER BY id ASC', (err, rows) => {
      if (err) {
        console.error('Inventory report error:', err);
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json(rows || []);
    });
  } else {
    // Summary report - comprehensive statistics
    const summary = {
      // Material Requests Statistics
      totalRequests: 0,
      pendingRequests: 0,
      approvedRequests: 0,
      rejectedRequests: 0,
      
      // Purchase Orders Statistics
      totalPurchaseOrders: 0,
      pendingPurchaseOrders: 0,
      completedPurchaseOrders: 0,
      
      // Delivery Statistics
      totalDeliveries: 0,
      pendingDeliveries: 0,
      deliveredOrders: 0,
      
      // Inventory Statistics
      totalInventoryItems: 0,
      totalInventoryQuantity: 0,
      uniqueInventoryItems: 0,
      
      // Financial Statistics (if available)
      totalPurchaseAmount: 0
    };
    
    let completedQueries = 0;
    const totalQueries = 12;
    
    const checkComplete = () => {
      completedQueries++;
      if (completedQueries === totalQueries) {
        res.json(summary);
      }
    };
    
    // Material Requests
    db.get("SELECT COUNT(*) as count FROM material_requests", (err, row) => {
      if (!err) summary.totalRequests = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT COUNT(*) as count FROM material_requests WHERE status = 'pending'", (err, row) => {
      if (!err) summary.pendingRequests = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT COUNT(*) as count FROM material_requests WHERE status = 'approved'", (err, row) => {
      if (!err) summary.approvedRequests = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT COUNT(*) as count FROM material_requests WHERE status = 'rejected'", (err, row) => {
      if (err) {
        console.error('Error counting rejected requests:', err);
      }
      summary.rejectedRequests = row?.count || 0;
      checkComplete();
    });
    
    // Purchase Orders
    db.get("SELECT COUNT(*) as count FROM purchase_orders", (err, row) => {
      if (!err) summary.totalPurchaseOrders = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT COUNT(*) as count FROM purchase_orders WHERE status = 'pending'", (err, row) => {
      if (!err) summary.pendingPurchaseOrders = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT COUNT(*) as count FROM purchase_orders WHERE status != 'pending'", (err, row) => {
      if (!err) summary.completedPurchaseOrders = row?.count || 0;
      checkComplete();
    });
    
    // Deliveries
    db.get("SELECT COUNT(*) as count FROM deliveries", (err, row) => {
      if (!err) summary.totalDeliveries = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT COUNT(*) as count FROM deliveries WHERE delivery_status = 'pending'", (err, row) => {
      if (!err) summary.pendingDeliveries = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT COUNT(*) as count FROM deliveries WHERE delivery_status = 'delivered'", (err, row) => {
      if (!err) summary.deliveredOrders = row?.count || 0;
      checkComplete();
    });
    
    // Inventory
    db.get("SELECT COUNT(*) as count FROM inventory", (err, row) => {
      if (!err) summary.uniqueInventoryItems = row?.count || 0;
      checkComplete();
    });
    
    db.get("SELECT SUM(quantity) as total FROM inventory", (err, row) => {
      if (!err) {
        summary.totalInventoryQuantity = row?.total || 0;
        summary.totalInventoryItems = row?.total || 0; // Keep for backward compatibility
      }
      checkComplete();
    });
    
    // Financial
    db.get("SELECT SUM(total_amount) as total FROM purchase_orders WHERE total_amount > 0", (err, row) => {
      if (!err) summary.totalPurchaseAmount = row?.total || 0;
      checkComplete();
    });
  }
});

// Supplier accepts a material request
app.put('/api/requests/:id/accept', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can accept requests' });
  }

  const { id } = req.params;

  // Check if this request is assigned to this supplier
  db.get('SELECT * FROM material_requests WHERE id = ? AND selected_supplier_id = ?', [id, req.user.id], (err, request) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!request) {
      return res.status(404).json({ error: 'Request not found or not assigned to you' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Request is not pending' });
    }

    // Update request to approved status
    db.run(
      'UPDATE material_requests SET status = ?, approved_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['approved', req.user.id, id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        // Generate Purchase Order
        const poNumber = `PO-${Date.now()}-${id}`;
        
        db.run(
          'INSERT INTO purchase_orders (request_id, po_number, supplier_id, supplier_name, supplier_email, total_amount) VALUES (?, ?, ?, ?, ?, ?)',
          [id, poNumber, req.user.id, req.user.username, req.user.email, request.total_price || 0],
          function(err) {
            if (err) {
              return res.status(500).json({ error: 'Failed to create purchase order' });
            }

            // Create delivery tracking entry
            db.run(
              'INSERT INTO deliveries (purchase_order_id, delivery_status) VALUES (?, ?)',
              [this.lastID, 'pending'],
              (err) => {
                if (err) {
                  console.error('Delivery tracking error:', err);
                }
              }
            );

            res.json({ 
              message: 'Request accepted and purchase order generated', 
              po_number: poNumber 
            });
          }
        );
      }
    );
  });
});

// Supplier rejects a material request
app.put('/api/requests/:id/reject-supplier', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can reject requests' });
  }

  const { id } = req.params;
  const { rejection_reason } = req.body;

  // Check if this request is assigned to this supplier
  db.get('SELECT * FROM material_requests WHERE id = ? AND selected_supplier_id = ?', [id, req.user.id], (err, request) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!request) {
      return res.status(404).json({ error: 'Request not found or not assigned to you' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Request is not pending' });
    }

    // Update request to rejected status
    db.run(
      'UPDATE material_requests SET status = ?, rejection_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['rejected', rejection_reason || 'Rejected by supplier', id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        res.json({ message: 'Request rejected' });
      }
    );
  });
});

// Materials Catalog Routes
app.get('/api/materials', (req, res) => {
  res.json(MATERIALS_CATALOG);
});

app.get('/api/materials/:id', (req, res) => {
  const material = getMaterialById(req.params.id);
  if (!material) {
    return res.status(404).json({ error: 'Material not found' });
  }
  res.json(material);
});

// Supplier Inventory Routes
// Get supplier's own inventory
app.get('/api/supplier-inventory', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can view supplier inventory' });
  }

  db.all(
    'SELECT * FROM supplier_inventory WHERE supplier_id = ? ORDER BY category, material_name',
    [req.user.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(rows);
    }
  );
});

// Get available suppliers for a specific material
app.get('/api/materials/:materialId/suppliers', authenticateToken, (req, res) => {
  const { materialId } = req.params;
  const { quantity } = req.query;

  let query = `
    SELECT si.*, u.username as supplier_name, u.email as supplier_email
    FROM supplier_inventory si
    JOIN users u ON si.supplier_id = u.id
    WHERE si.material_id = ? AND u.status = 'approved'
  `;

  if (quantity) {
    query += ` AND si.quantity >= ${parseFloat(quantity)}`;
  }

  query += ' ORDER BY si.price_per_unit ASC';

  db.all(query, [materialId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Add or update item in supplier inventory
app.post('/api/supplier-inventory', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can add inventory' });
  }

  const { material_id, quantity, price_per_unit } = req.body;

  if (!material_id || quantity === undefined || price_per_unit === undefined) {
    return res.status(400).json({ error: 'Material ID, quantity, and price per unit are required' });
  }

  if (quantity < 0 || price_per_unit < 0) {
    return res.status(400).json({ error: 'Quantity and price must be positive numbers' });
  }

  const material = getMaterialById(material_id);
  if (!material) {
    return res.status(400).json({ error: 'Invalid material ID' });
  }

  db.run(
    `INSERT INTO supplier_inventory (supplier_id, material_id, material_name, material_unit, category, quantity, price_per_unit)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(supplier_id, material_id) DO UPDATE SET
     quantity = excluded.quantity,
     price_per_unit = excluded.price_per_unit,
     last_updated = CURRENT_TIMESTAMP`,
    [req.user.id, material_id, material.name, material.unit, material.category, quantity, price_per_unit],
    function(err) {
      if (err) {
        console.error('Supplier inventory error:', err);
        return res.status(500).json({ error: 'Database error: ' + err.message });
      }
      res.json({ 
        id: this.lastID, 
        message: 'Inventory item added/updated successfully',
        changes: this.changes
      });
    }
  );
});

// Update supplier inventory item
app.put('/api/supplier-inventory/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can update inventory' });
  }

  const { id } = req.params;
  const { quantity, price_per_unit } = req.body;

  if (quantity === undefined || price_per_unit === undefined) {
    return res.status(400).json({ error: 'Quantity and price per unit are required' });
  }

  if (quantity < 0 || price_per_unit < 0) {
    return res.status(400).json({ error: 'Quantity and price must be positive numbers' });
  }

  db.run(
    'UPDATE supplier_inventory SET quantity = ?, price_per_unit = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ? AND supplier_id = ?',
    [quantity, price_per_unit, id, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Inventory item not found or unauthorized' });
      }
      res.json({ message: 'Inventory item updated successfully' });
    }
  );
});

// Delete supplier inventory item
app.delete('/api/supplier-inventory/:id', authenticateToken, (req, res) => {
  if (req.user.role !== 'supplier') {
    return res.status(403).json({ error: 'Only suppliers can delete inventory' });
  }

  const { id } = req.params;

  db.run(
    'DELETE FROM supplier_inventory WHERE id = ? AND supplier_id = ?',
    [id, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Inventory item not found or unauthorized' });
      }
      res.json({ message: 'Inventory item deleted successfully' });
    }
  );
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

