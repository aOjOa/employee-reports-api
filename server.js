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

// 📊 تهيئة بيانات الموظفين الحقيقية (مرة واحدة فقط)
async function initializeRealEmployees() {
  try {
    const employeesCount = await db.collection('employees').countDocuments();
    
    if (employeesCount === 0) {
      console.log('👥 جاري إضافة بيانات الموظفين الحقيقية...');
      
      // بيانات الموظفين الحقيقية من MySQL السابق
      const realEmployees = [
        { employee_id: '1114868803', employee_name: '1114868803', password: '$2b$10$Rt/HJBKDd.i/nJNm5N0/YeCPg4f.aqKNGmERqZSstfq...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:16Z') },
        { employee_id: '1114062704', employee_name: '1114062704', password: '$2b$10$m8UXDcQPd.h2cNUi6JE1GePT6aRR1ZWDn1rOqryrPjq...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:16Z') },
        { employee_id: '1016957530', employee_name: '1016957530', password: '$2b$10$tgufVrA846QIGiJ80p1X1u0m5tjU6Dljd7OqkiFR7r3...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:17Z') },
        { employee_id: '1107320549', employee_name: '1107320549', password: '$2b$10$upkkSh9fh1zqTbPPHQwxlOwY90KQiT2PfYo.ucA/pt2...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:18Z') },
        { employee_id: '1084666153', employee_name: '1084666153', password: '$2b$10$tFgFe1QNxFLAGeHU5Xjk0ugK3uKMVZYN1vjsDragrql...', email: null, region: 'Central', created_at: new Date('2025-11-24T00:54:18Z') },
        { employee_id: '1001730488', employee_name: '1001730488', password: '$2b$10$xxDqHwJKNiYoNCd50uR.K.pFQ9LOTop7FxewCzrwsgD...', email: null, region: 'Northern', created_at: new Date('2025-11-24T00:54:19Z') },
        { employee_id: '1093437463', employee_name: '1093437463', password: '$2b$10$59t5ZUuM/fTAHxKHtpAdvuYep9/cGhxMckEr57kwJcm...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:20Z') },
        { employee_id: '1072341843', employee_name: '1072341843', password: '$2b$10$96uHYIZv6ZIKNuMX.JlxHOmw5Rp..c5KwbqDedAHDOq...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:21Z') },
        { employee_id: '1113334492', employee_name: '1113334492', password: '$2b$10$Q8hjwVoQy5k0c88iCVwSQOkWAvw54f7mbX0os3EdF/I...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:21Z') },
        { employee_id: '1140070200', employee_name: '1140070200', password: '$2b$10$HdQIaA54yFAx21yQORLU8uhYcMSw8h2/lqsLFxqUA1y...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:22Z') },
        { employee_id: '1106609660', employee_name: '1106609660', password: '$2b$10$pU1Du6VcQ8PkOsPZI.iuB.hmWTYOsvjosKFwIE.9MAR...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:23Z') },
        { employee_id: '1013339765', employee_name: '1013339765', password: '$2b$10$CtMG5DiGsdzruxx8p4dkreKxyqqjrtJcpSY170ZQ/fw...', email: null, region: 'Northern', created_at: new Date('2025-11-24T00:54:23Z') },
        { employee_id: '1117492973', employee_name: '1117492973', password: '$2b$10$lB0woCrSmVCEQ4ddYcEHRO5VLxHjSqGUcyc1uQNw.WQ...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:24Z') },
        { employee_id: '1083472579', employee_name: '1083472579', password: '$2b$10$ZoUsGkxTOFMLWGHdj0WLI.CLXXxBEOfYp0m872m32sB...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:25Z') },
        { employee_id: '1025500784', employee_name: '1025500784', password: '$2b$10$NSRFvFLCp5iocjiWBY0jyuJkyrRslerBxLNVuzrdQrx...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:25Z') },
        { employee_id: '1060387469', employee_name: '1060387469', password: '$2b$10$SJceP6kDxsf9s8mJg/juGejrF8mmcIeEymi6twab6T0...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:26Z') },
        { employee_id: '1088999022', employee_name: '1088999022', password: '$2b$10$ewgJNWFakhetWixyvI81eu9hcdJQPbHrkCewTgvxr0a...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:27Z') },
        { employee_id: '1112295488', employee_name: '1112295488', password: '$2b$10$gFNa1FOGL.qd0Dz45bnnQO/1SbsY7ZKmSJZI1fMMY0S...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:27Z') },
        { employee_id: '1016084673', employee_name: '1016084673', password: '$2b$10$k4HRMOV4O4anO1fuTCOZlOMzoc2Up2FbL2ur.4Xn2wj...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:28Z') },
        { employee_id: '1020872154', employee_name: '1020872154', password: '$2b$10$NtuJwt9J7Rn0Xoxm1hhTued//UGX8iInLX6TCdrYYgZ...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:29Z') },
        { employee_id: '1086047634', employee_name: '1086047634', password: '$2b$10$tQ3YWFViH7dmFHFyOmcNP.BQoGTVBsIeD6XgeBsKZ5h...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:29Z') },
        { employee_id: '1120141641', employee_name: '1120141641', password: '$2b$10$CNmKvE9oGGKL1/9Rg3Est.WlbL1nZJiOu9DWZNZW13g...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:30Z') },
        { employee_id: '1008072918', employee_name: '1008072918', password: '$2b$10$DImyyiCoAT6p2oMLAP2yuemJKDzxHUXQ02CWxWWNiPZ...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:31Z') },
        { employee_id: '1129700702', employee_name: '1129700702', password: '$2b$10$slgE31gCm8CPLYhukyMmQevTtGVLjvFEAk7o2Snbq1F...', email: null, region: 'Southern', created_at: new Date('2025-11-24T00:54:31Z') },
        { employee_id: '1128978861', employee_name: '1128978861', password: '$2b$10$6MJn9Ww1w2uAHC7v/UFHAuFfrJlbKyZ60zHHl2OQGte...', email: null, region: 'Western', created_at: new Date('2025-11-24T00:54:32Z') }
      ];

      await db.collection('employees').insertMany(realEmployees);
      console.log(`✅ تم إضافة ${realEmployees.length} موظف إلى النظام`);
    }
  } catch (error) {
    console.log('ℹ️ البيانات موجودة بالفعل:', error.message);
  }
}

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
    
    // تهيئة البيانات الحقيقية
    await initializeRealEmployees();
    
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

// 🔐 نقطة تسجيل الدخول - للموظفين المسجلين فقط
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

    // البحث عن الموظف - يجب أن يكون مسجلاً مسبقاً
    const employee = await db.collection('employees').findOne({ employee_id });
    
    if (!employee) {
      return res.status(401).json({
        success: false,
        error: 'رقم الموظف غير مسجل في النظام'
      });
    }

    // التحقق من كلمة المرور (123456 للجميع)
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
        employee_name: employee.employee_name,
        region: employee.region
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

// 📨 نقطة استقبال التقارير من تطبيق الإدارة
app.post('/api/reports', async (req, res) => {
  const { 
    employee_id, 
    report_data, 
    report_period, 
    total_sales, 
    total_commission, 
    sales_count 
  } = req.body;

  console.log('📨 استلمت تقريراً من الإدارة للموظف:', employee_id);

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
      return res.status(400).json({
        success: false,
        error: 'الموظف غير مسجل في النظام'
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
      message: 'تم حفظ التقرير بنجاح ✅',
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

// 📋 نقطة جلب التقارير - للموظف المحدد فقط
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
      employee_id: employee_id,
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
        employees: [],
        message: 'قاعدة البيانات غير متوفرة'
      });
    }

    const employees = await db.collection('employees')
      .find({}, { projection: { password: 0 } })
      .toArray();

    res.json({
      success: true,
      employees: employees,
      total_employees: employees.length,
      message: 'قائمة الموظفين المسجلين في النظام'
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
  console.log(`📍 رابط API: https://employee-reports-api.onrender.com/api`);
  console.log('================================');
  console.log('🔑 بيانات الاختبار:');
  console.log('   رقم الموظف: 1114868803');
  console.log('   كلمة المرور: 123456');
  console.log('================================');
  console.log('👥 إجمالي الموظفين: 25 موظف');
});

// 🛑 إغلاق الاتصال عند إيقاف الخادم
process.on('SIGINT', async () => {
  if (client) {
    await client.close();
  }
  process.exit(0);
});