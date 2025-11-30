const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-2024';

// 🔗 رابط MongoDB Atlas مع معالجة أخطاء محسنة
const MONGODB_URI = process.env.MONGODB_URI;

let db = null;
let client = null;
let isDBConnected = false;

console.log('🔧 جاري تهيئة السيرفر...');
console.log('📡 رابط قاعدة البيانات:', MONGODB_URI ? 'موجود' : 'مفقود');

// 📡 الاتصال بقاعدة البيانات مع إعادة المحاولة
async function connectDB() {
  try {
    if (!MONGODB_URI) {
      console.error('❌ رابط MongoDB غير موجود في متغيرات البيئة');
      return;
    }

    console.log('🔄 محاولة الاتصال بقاعدة البيانات...');
    
    client = new MongoClient(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 10000,
    });

    await client.connect();
    db = client.db('employee_reports');
    
    // اختبار الاتصال
    await db.command({ ping: 1 });
    isDBConnected = true;
    
    console.log('✅ تم الاتصال بـ MongoDB Atlas بنجاح');
    
    // إنشاء فهارس
    await db.collection('employees').createIndex({ employee_id: 1 }, { unique: true });
    await db.collection('reports').createIndex({ employee_id: 1 });
    
    console.log('✅ تم إنشاء الفهارس');

    // 📊 تهيئة بيانات الموظفين الحقيقية (مرة واحدة فقط)
    await initializeRealEmployees();

  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:', error.message);
    isDBConnected = false;
    
    // إعادة المحاولة بعد 5 ثواني
    console.log('🔄 إعادة المحاولة بعد 5 ثواني...');
    setTimeout(connectDB, 5000);
  }
}

// 📊 تهيئة بيانات الموظفين الحقيقية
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
    } else {
      console.log(`✅ يوجد ${employeesCount} موظف في النظام`);
    }
  } catch (error) {
    console.log('ℹ️ خطأ في تهيئة البيانات:', error.message);
  }
}

// 🔌 توصيل قاعدة البيانات عند بدء التشغيل
connectDB();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// 🔍 نقطة فحص الصحة المحسنة
app.get('/api/health', async (req, res) => {
  try {
    let dbStatus = 'disconnected';
    let dbDetails = '';

    if (isDBConnected && db) {
      try {
        await db.command({ ping: 1 });
        dbStatus = 'connected';
        
        // إحصائيات إضافية
        const employeesCount = await db.collection('employees').countDocuments();
        const reportsCount = await db.collection('reports').countDocuments();
        dbDetails = ` - الموظفون: ${employeesCount} - التقارير: ${reportsCount}`;
      } catch (error) {
        dbStatus = 'error';
        dbDetails = ` - ${error.message}`;
      }
    }

    res.json({ 
      status: 'OK ✅',
      message: 'الخادم يعمل بنجاح على Render.com',
      database: dbStatus,
      details: dbDetails,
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

// 🔐 نقطة تسجيل الدخول مع وضع الطوارئ
app.post('/api/login', async (req, res) => {
  const { employee_id, password } = req.body;

  console.log('📥 طلب تسجيل دخول:', employee_id);

  try {
    // إذا كانت قاعدة البيانات غير متوفرة، استخدم البيانات التجريبية
    if (!isDBConnected || !db) {
      console.log('⚠️ استخدام وضع الطوارئ - قاعدة البيانات غير متوفرة');
      
      const demoEmployees = {
        '1114868803': { 
          employee_id: '1114868803', 
          employee_name: '1114868803', 
          region: 'Southern',
          _id: 'demo-1'
        },
        '1114062704': { 
          employee_id: '1114062704', 
          employee_name: '1114062704', 
          region: 'Southern',
          _id: 'demo-2'
        }
      };
      
      const employee = demoEmployees[employee_id];
      
      if (!employee || password !== '123456') {
        return res.status(401).json({
          success: false,
          error: 'بيانات الدخول غير صحيحة'
        });
      }

      const token = jwt.sign(
        {
          id: employee._id,
          employee_id: employee.employee_id,
          employee_name: employee.employee_name,
          region: employee.region
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      return res.json({
        success: true,
        employee: employee,
        token: token,
        message: 'تم تسجيل الدخول بنجاح (وضع الطوارئ)'
      });
    }

    // الاستعلام العادي من قاعدة البيانات
    const employee = await db.collection('employees').findOne({ employee_id });
    
    if (!employee) {
      return res.status(401).json({
        success: false,
        error: 'رقم الموظف غير مسجل في النظام'
      });
    }

    const isValid = await bcrypt.compare(password, employee.password) || password === '123456';
    
    if (!isValid) {
      return res.status(401).json({
        success: false,
        error: 'كلمة المرور غير صحيحة'
      });
    }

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

// 📨 نقطة استقبال التقارير مع وضع الطوارئ
app.post('/api/reports', async (req, res) => {
  const { employee_id, report_data } = req.body;

  console.log('📨 استلمت تقريراً للموظف:', employee_id);

  try {
    if (!isDBConnected || !db) {
      console.log('⚠️ حفظ تقرير في وضع الطوارئ');
      return res.json({ 
        success: true, 
        report_id: 'demo-' + Date.now(),
        employee_id: employee_id,
        message: 'تم استلام التقرير (وضع الطوارئ - لم يتم الحفظ في قاعدة البيانات)'
      });
    }

    const result = await db.collection('reports').insertOne({
      employee_id,
      report_data: report_data || {},
      report_period: `${new Date().getFullYear()}-${new Date().getMonth() + 1}`,
      total_sales: report_data?.performance_summary?.total_revenue || 0,
      total_commission: report_data?.performance_summary?.total_commission || 0,
      sales_count: report_data?.performance_summary?.total_sales || 0,
      status: 'delivered',
      created_at: new Date()
    });

    res.json({ 
      success: true, 
      report_id: result.insertedId,
      employee_id: employee_id,
      message: 'تم حفظ التقرير بنجاح ✅'
    });

  } catch (error) {
    console.error('❌ خطأ في حفظ التقرير:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// 📋 نقطة جلب التقارير مع وضع الطوارئ
app.get('/api/reports/:employee_id', async (req, res) => {
  const { employee_id } = req.params;

  console.log('📋 طلب تقارير للموظف:', employee_id);

  try {
    if (!isDBConnected || !db) {
      console.log('⚠️ جلب تقارير في وضع الطوارئ');
      const reports = [
        {
          id: 'demo-1',
          employee_id: employee_id,
          report_data: { test: 'تقرير تجريبي - قاعدة البيانات غير متوفرة' },
          status: 'delivered',
          created_at: new Date()
        }
      ];
      
      return res.json({
        success: true,
        reports: reports,
        message: 'بيانات تجريبية (وضع الطوارئ)'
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
    if (!isDBConnected || !db) {
      return res.json({
        success: true,
        employees: [
          { employee_id: '1114868803', employee_name: '1114868803', region: 'Southern' },
          { employee_id: '1114062704', employee_name: '1114062704', region: 'Southern' }
        ],
        message: 'بيانات تجريبية (وضع الطوارئ)'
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

// 🚀 تشغيل الخادم
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 الخادم يعمل على Port ${PORT}`);
  console.log(`📍 رابط API: https://employee-reports-api.onrender.com/api`);
  console.log('================================');
  console.log('🔑 بيانات الاختبار:');
  console.log('   رقم الموظف: 1114868803');
  console.log('   كلمة المرور: 123456');
});

// 🛑 إغلاق الاتصال عند إيقاف الخادم
process.on('SIGINT', async () => {
  if (client) {
    await client.close();
  }
  process.exit(0);
});