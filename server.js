const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const app = express();

// ✅ إعدادات CORS للسماح بجميع المصادر
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: false
}));

app.use(express.json());

// ✅ اتصال MySQL مع إعدادات Render
const getDbConfig = () => {
  return {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'employee_reports_system',
    port: process.env.DB_PORT || 3306,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    connectTimeout: 60000,
    acquireTimeout: 60000,
    timeout: 60000,
  };
};

// ✅ تهيئة قاعدة البيانات
const initializeDatabase = async () => {
  try {
    const dbConfig = getDbConfig();
    const db = await mysql.createConnection(dbConfig);
    
    // إنشاء الجداول
    await db.execute(`
      CREATE TABLE IF NOT EXISTS employees (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) UNIQUE NOT NULL,
        employee_name VARCHAR(255) NOT NULL,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        region VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS employee_reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        employee_id VARCHAR(100) NOT NULL,
        report_data JSON NOT NULL,
        report_period VARCHAR(50),
        total_sales DECIMAL(12,2) DEFAULT 0,
        total_commission DECIMAL(12,2) DEFAULT 0,
        sales_count INT DEFAULT 0,
        status ENUM('pending', 'delivered', 'read') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // إضافة موظفين تجريبيين
    const hashedPassword = await bcrypt.hash('123456', 10);
    
    await db.execute(
      'INSERT IGNORE INTO employees (employee_id, employee_name, password, email, region) VALUES (?, ?, ?, ?, ?)',
      ['1001', 'أحمد محمد', hashedPassword, 'ahmed@company.com', 'الرياض']
    );
    
    await db.execute(
      'INSERT IGNORE INTO employees (employee_id, employee_name, password, email, region) VALUES (?, ?, ?, ?, ?)',
      ['1002', 'فاطمة عبدالله', hashedPassword, 'fatima@company.com', 'جدة']
    );

    console.log('✅ تم إنشاء الجداول وإضافة بيانات تجريبية');
    await db.end();
    
  } catch (error) {
    console.error('❌ خطأ في تهيئة قاعدة البيانات:', error);
  }
};

// ✅ middleware للاتصال بقاعدة البيانات
app.use(async (req, res, next) => {
  try {
    const dbConfig = getDbConfig();
    req.db = await mysql.createConnection(dbConfig);
    next();
  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:', error);
    res.status(500).json({ 
      success: false,
      error: 'فشل الاتصال بقاعدة البيانات' 
    });
  }
});

// ✅ إغلاق اتصال قاعدة البيانات بعد كل طلب
app.use((req, res, next) => {
  const oldSend = res.send;
  res.send = function(data) {
    if (req.db) {
      req.db.end().catch(console.error);
    }
    oldSend.call(this, data);
  };
  next();
});

// ✅ نقطة فحص الصحة
app.get('/api/health', async (req, res) => {
  try {
    await req.db.execute('SELECT 1');
    res.json({ 
      status: 'OK', 
      message: 'الخادم وقاعدة البيانات يعملان',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      message: 'فشل الاتصال بقاعدة البيانات',
      error: error.message 
    });
  }
});

// ✅ نقطة تسجيل الدخول
app.post('/api/login', async (req, res) => {
  const { employee_id, password } = req.body;

  console.log('📥 طلب تسجيل دخول:', { employee_id });

  try {
    const [employees] = await req.db.execute(
      'SELECT * FROM employees WHERE employee_id = ?',
      [employee_id]
    );

    if (employees.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'رقم الموظف غير صحيح'
      });
    }

    const employee = employees[0];
    const isValid = await bcrypt.compare(password, employee.password);
    
    if (!isValid) {
      return res.status(401).json({
        success: false,
        error: 'كلمة المرور غير صحيحة'
      });
    }

    // إنشاء JWT Token
    const token = jwt.sign(
      {
        id: employee.id,
        employee_id: employee.employee_id,
        employee_name: employee.employee_name
      },
      process.env.JWT_SECRET || 'fallback-secret-key',
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      employee: {
        id: employee.id,
        employee_id: employee.employee_id,
        employee_name: employee.employee_name,
        email: employee.email,
        region: employee.region,
      },
      token: token,
      message: 'تم تسجيل الدخول بنجاح'
    });

  } catch (error) {
    console.error('❌ خطأ في تسجيل الدخول:', error);
    res.status(500).json({
      success: false,
      error: 'خطأ في الخادم: ' + error.message
    });
  }
});

// ✅ استقبال التقارير
app.post('/api/reports', async (req, res) => {
  const { 
    employee_id, 
    report_data, 
    report_period, 
    total_sales, 
    total_commission, 
    sales_count 
  } = req.body;

  console.log('📨 استلام تقرير جديد:', { employee_id, total_sales, total_commission });

  try {
    // التحقق من وجود الموظف
    const [employeeRows] = await req.db.execute(
      'SELECT id FROM employees WHERE employee_id = ?',
      [employee_id]
    );

    let employeeDbId;
    if (employeeRows.length === 0) {
      // إنشاء موظف جديد إذا لم يكن موجوداً
      const hashedPassword = await bcrypt.hash('123456', 10);
      const [result] = await req.db.execute(
        'INSERT INTO employees (employee_id, employee_name, password, region) VALUES (?, ?, ?, ?)',
        [employee_id, employee_id, hashedPassword, report_data.employee_info?.region || 'غير محدد']
      );
      employeeDbId = result.insertId;
    } else {
      employeeDbId = employeeRows[0].id;
    }

    // حفظ التقرير
    const [result] = await req.db.execute(
      `INSERT INTO employee_reports 
       (employee_id, report_data, report_period, total_sales, total_commission, sales_count) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        employee_id,
        JSON.stringify(report_data),
        report_period,
        total_sales,
        total_commission,
        sales_count
      ]
    );

    res.json({ 
      success: true, 
      report_id: result.insertId,
      employee_id: employee_id,
      message: 'تم استلام وحفظ التقرير بنجاح'
    });
  } catch (error) {
    console.error('❌ خطأ في حفظ التقرير:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ✅ جلب تقارير الموظف
app.get('/api/reports/:employee_id', async (req, res) => {
  const { employee_id } = req.params;

  try {
    const [rows] = await req.db.execute(
      `SELECT * FROM employee_reports 
       WHERE employee_id = ? 
       ORDER BY created_at DESC`,
      [employee_id]
    );

    res.json({
      success: true,
      reports: rows.map(row => ({
        ...row,
        report_data: typeof row.report_data === 'string' 
          ? JSON.parse(row.report_data) 
          : row.report_data
      }))
    });
  } catch (error) {
    console.error('❌ خطأ في جلب التقارير:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ✅ جلب جميع الموظفين
app.get('/api/employees', async (req, res) => {
  try {
    const [employees] = await req.db.execute(
      'SELECT employee_id, employee_name, email, region FROM employees'
    );

    res.json({
      success: true,
      employees: employees
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ✅ تشغيل الخادم
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await initializeDatabase();
  
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 الخادم يعمل على port ${PORT}`);
    console.log(`📍 البيئة: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔍 نقطة فحص الصحة: /api/health`);
  });
};

startServer().catch(console.error);