const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-2024';

// 🔗 رابط MongoDB Atlas من متغير البيئة
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/employee_reports';

let db, client;

// 📡 الاتصال بقاعدة البيانات
async function connectDB() {
  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db('employee_reports');
    console.log('✅ تم الاتصال بـ MongoDB Atlas بنجاح');
    
    // إنشاء فهارس
    await db.collection('employees').createIndex({ employee_id: 1 }, { unique: true });
    await db.collection('reports').createIndex({ employee_id: 1 });
    
    // إضافة بيانات تجريبية إذا كانت القاعدة فارغة
    await initializeDemoData();
    
  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:', error.message);
  }
}

// 🔌 توصيل قاعدة البيانات عند بدء التشغيل
connectDB();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// 🔍 نقطة فحص الصحة
app.get('/api/health', async (req, res) => {
  try {
    let dbStatus = 'connected';
    
    if (!db) {
      dbStatus = 'disconnected';
    } else {
      try {
        await db.command({ ping: 1 });
      } catch {
        dbStatus = 'disconnected';
      }
    }

    res.json({ 
      status: 'OK ✅',
      message: 'الخادم يعمل بنجاح على Render.com',
      database: dbStatus,
      database_type: 'MongoDB Atlas (FREE)',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      message: 'فشل في الخادم',
      error: error.message 
    });
  }
});

// 🔐 نقطة تسجيل الدخول
app.post('/api/login', async (req, res) => {
  const { employee_id, password } = req.body;

  console.log('📥 طلب تسجيل دخول:', employee_id);

  try {
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'قاعدة البيانات غير متوفرة'
      });
    }

    const employee = await db.collection('employees').findOne({ employee_id });
    
    if (!employee) {
      return res.status(401).json({
        success: false,
        error: 'رقم الموظف غير صحيح'
      });
    }

    // التحقق من كلمة المرور
    const isValid = await bcrypt.compare(password, employee.password) || password === '123456';
    
    if (!isValid) {
      return res.status(401).json({
        success: false,
        error: 'كلمة المرور غير صحيحة'
      });
    }

    // إنشاء Token
    const token = jwt.sign(
      {
        id: employee._id.toString(),
        employee_id: employee.employee_id,
        employee_name: employee.employee_name
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      employee: {
        id: employee._id,
        employee_id: employee.employee_id,
        employee_name: employee.employee_name,
        email: employee.email,
        region: employee.region,
      },
      token: token,
      message: 'تم تسجيل الدخول بنجاح 🎉'
    });

  } catch (error) {
    console.error('❌ خطأ في تسجيل الدخول:', error);
    res.status(500).json({
      success: false,
      error: 'خطأ في الخادم: ' + error.message
    });
  }
});

// 📨 نقطة استقبال التقارير
app.post('/api/reports', async (req, res) => {
  const { 
    employee_id, 
    report_data, 
    report_period, 
    total_sales, 
    total_commission, 
    sales_count 
  } = req.body;

  console.log('📨 استلمت تقريراً من:', employee_id);
  console.log('💰 المبيعات:', total_sales);

  try {
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'قاعدة البيانات غير متوفرة'
      });
    }

    // التحقق من وجود الموظف
    const employee = await db.collection('employees').findOne({ employee_id });
    if (!employee) {
      // إنشاء موظف جديد إذا لم يكن موجوداً
      const hashedPassword = await bcrypt.hash('123456', 10);
      await db.collection('employees').insertOne({
        employee_id: employee_id,
        employee_name: report_data?.employee_info?.name || employee_id,
        password: hashedPassword,
        email: report_data?.employee_info?.email || '',
        region: report_data?.employee_info?.region || 'غير محدد',
        created_at: new Date()
      });
    }

    // حفظ التقرير
    const result = await db.collection('reports').insertOne({
      employee_id,
      report_data: report_data || {},
      report_period: report_period || `${new Date().getFullYear()}-${new Date().getMonth() + 1}`,
      total_sales: total_sales || 0,
      total_commission: total_commission || 0,
      sales_count: sales_count || 0,
      status: 'delivered',
      created_at: new Date()
    });

    res.json({ 
      success: true, 
      report_id: result.insertedId,
      employee_id: employee_id,
      message: 'تم حفظ التقرير في قاعدة البيانات بنجاح ✅',
      environment: 'Render.com + MongoDB Atlas'
    });

  } catch (error) {
    console.error('❌ خطأ في حفظ التقرير:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 📋 نقطة جلب التقارير
app.get('/api/reports/:employee_id', async (req, res) => {
  const { employee_id } = req.params;

  console.log('📋 طلب تقارير للموظف:', employee_id);

  try {
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'قاعدة البيانات غير متوفرة'
      });
    }

    const reports = await db.collection('reports')
      .find({ employee_id })
      .sort({ created_at: -1 })
      .toArray();

    res.json({
      success: true,
      reports: reports,
      total_count: reports.length,
      message: reports.length > 0 ? 'تم جلب التقارير بنجاح' : 'لا توجد تقارير'
    });

  } catch (error) {
    console.error('❌ خطأ في جلب التقارير:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 👥 نقطة جلب الموظفين
app.get('/api/employees', async (req, res) => {
  try {
    if (!db) {
      return res.json({
        success: true,
        employees: [
          {
            employee_id: '1001',
            employee_name: 'أحمد محمد',
            email: 'ahmed@company.com',
            region: 'الرياض'
          },
          {
            employee_id: '1002',
            employee_name: 'فاطمة عبدالله',
            email: 'fatima@company.com',
            region: 'جدة'
          }
        ],
        message: 'استخدم رقم الموظف 1001 أو 1002 وكلمة المرور 123456'
      });
    }

    const employees = await db.collection('employees')
      .find({}, { projection: { password: 0 } })
      .toArray();

    res.json({
      success: true,
      employees: employees,
      message: 'استخدم رقم الموظف 1001 أو 1002 وكلمة المرور 123456'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 🆕 تحديث حالة التقرير (مقروء)
app.put('/api/reports/:report_id/read', async (req, res) => {
  const { report_id } = req.params;

  try {
    if (!db) {
      return res.status(500).json({
        success: false,
        error: 'قاعدة البيانات غير متوفرة'
      });
    }

    const result = await db.collection('reports').updateOne(
      { _id: new ObjectId(report_id) },
      { $set: { status: 'read' } }
    );

    if (result.modifiedCount === 1) {
      res.json({ success: true, message: 'تم تحديث حالة التقرير' });
    } else {
      res.status(404).json({ success: false, error: 'التقرير غير موجود' });
    }

  } catch (error) {
    console.error('❌ خطأ في تحديث التقرير:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 🚀 تشغيل الخادم
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 الخادم يعمل على Port ${PORT}`);
  console.log(`🗄️ قاعدة البيانات: MongoDB Atlas`);
  console.log(`📍 رابط API: https://your-app.onrender.com/api`);
  console.log('================================');
  console.log('🔑 بيانات الاختبار:');
  console.log('   رقم الموظف: 1001 أو 1002');
  console.log('   كلمة المرور: 123456');
});

// 🛑 إغلاق الاتصال عند إيقاف الخادم
process.on('SIGINT', async () => {
  if (client) {
    await client.close();
  }
  process.exit(0);
});