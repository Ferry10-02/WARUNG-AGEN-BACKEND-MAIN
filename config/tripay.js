const axios = require('axios');
const crypto = require('crypto');

const API_KEY = process.env.TRIPAY_API_KEY || '';
const PRIVATE_KEY = process.env.TRIPAY_PRIVATE_KEY || '';
const BASE_URL = process.env.TRIPAY_BASE_URL || 'https://tripay.co.id/api';
const MERCHANT_CODE = process.env.TRIPAY_MERCHANT_CODE || '';

// Tripay HTTP Client
const tripayClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    Accept: 'application/json',
    Authorization: `Bearer ${API_KEY}`
  }
});

// Signature verification untuk Tripay callback
const generateSignature = (body) => {
  return crypto
    .createHmac('sha256', PRIVATE_KEY)
    .update(JSON.stringify(body))
    .digest('hex');
};

// QRIS/VA Payment untuk Topup dan Pembelian Pulsa/Data
exports.createQr = async ({ amount, order_id, description, phone, email, name, return_url, callback_url }) => {
  try {
    const data = {
      method: 'qris',
      merchant_ref: order_id,
      amount: amount,
      customer_name: name || 'Customer',
      customer_email: email || '',
      customer_phone: phone || '',
      order_items: [
        {
          sku: order_id,
          name: description,
          price: amount,
          quantity: 1
        }
      ],
      return_url: return_url || process.env.RETURN_URL || 'https://yourdomain.com/payment/success',
      callback_url: callback_url || process.env.CALLBACK_URL || 'https://yourdomain.com/api/payment/callback',
      signature: crypto
        .createHmac('sha256', PRIVATE_KEY)
        .update(`${MERCHANT_CODE}${order_id}${amount}`)
        .digest('hex')
    };

    const response = await tripayClient.post('/transaction/create', data);
    
    if (response.data.success) {
      return {
        success: true,
        provider: 'tripay',
        order_id: order_id,
        amount: amount,
        description: description,
        payment_url: response.data.data.payment_url,
        qris_url: response.data.data.qr_image,
        reference: order_id,
        pay_code: response.data.data.pay_code,
        expired_time: response.data.data.expired_time,
        status: 'pending'
      };
    }
    
    return {
      success: false,
      message: response.data.message || 'Gagal membuat payment'
    };
  } catch (error) {
    console.error('Tripay createQr error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal terhubung ke Tripay: ' + error.message
    };
  }
};

// PULSA - Create Pulsa Order via Tripay
exports.buyPulsa = async ({ phone_number, operator, nominal, customer_name, email, phone, reference }) => {
  try {
    const amount = nominal; // nominal pulsa adalah harga yang dibayarkan
    
    const data = {
      method: 'qris',
      merchant_ref: reference,
      amount: amount,
      customer_name: customer_name || 'Customer',
      customer_email: email || '',
      customer_phone: phone || phone_number,
      order_items: [
        {
          sku: `PULSA-${operator.toUpperCase()}`,
          name: `Pulsa ${operator.toUpperCase()} - ${phone_number}`,
          price: amount,
          quantity: 1
        }
      ],
      signature: crypto
        .createHmac('sha256', PRIVATE_KEY)
        .update(`${MERCHANT_CODE}${reference}${amount}`)
        .digest('hex')
    };

    const response = await tripayClient.post('/transaction/create', data);

    if (response.data.success) {
      return {
        success: true,
        order_id: reference,
        amount: amount,
        payment_url: response.data.data.payment_url,
        qris_url: response.data.data.qr_image,
        pay_code: response.data.data.pay_code,
        expired_time: response.data.data.expired_time,
        operator: operator,
        phone_number: phone_number,
        status: 'pending'
      };
    }

    return {
      success: false,
      message: response.data.message || 'Gagal membuat order pulsa'
    };
  } catch (error) {
    console.error('Tripay buyPulsa error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal terhubung ke Tripay: ' + error.message
    };
  }
};

// DATA - Create Data Package Order via Tripay
exports.buyData = async ({ phone_number, operator, package_name, nominal, customer_name, email, phone, reference }) => {
  try {
    const amount = nominal; // nominal paket data adalah harga yang dibayarkan

    const data = {
      method: 'qris',
      merchant_ref: reference,
      amount: amount,
      customer_name: customer_name || 'Customer',
      customer_email: email || '',
      customer_phone: phone || phone_number,
      order_items: [
        {
          sku: `DATA-${operator.toUpperCase()}`,
          name: `Paket Data ${operator.toUpperCase()} - ${package_name} - ${phone_number}`,
          price: amount,
          quantity: 1
        }
      ],
      signature: crypto
        .createHmac('sha256', PRIVATE_KEY)
        .update(`${MERCHANT_CODE}${reference}${amount}`)
        .digest('hex')
    };

    const response = await tripayClient.post('/transaction/create', data);

    if (response.data.success) {
      return {
        success: true,
        order_id: reference,
        amount: amount,
        payment_url: response.data.data.payment_url,
        qris_url: response.data.data.qr_image,
        pay_code: response.data.data.pay_code,
        expired_time: response.data.data.expired_time,
        operator: operator,
        phone_number: phone_number,
        package_name: package_name,
        status: 'pending'
      };
    }

    return {
      success: false,
      message: response.data.message || 'Gagal membuat order paket data'
    };
  } catch (error) {
    console.error('Tripay buyData error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal terhubung ke Tripay: ' + error.message
    };
  }
};

// Check Transaction Status
exports.checkTransaction = async (merchant_ref) => {
  try {
    const signature = crypto
      .createHmac('sha256', PRIVATE_KEY)
      .update(MERCHANT_CODE + merchant_ref)
      .digest('hex');

    const response = await tripayClient.get(`/transaction/detail`, {
      params: {
        merchant_ref: merchant_ref,
        signature: signature
      }
    });

    if (response.data.success) {
      return {
        success: true,
        data: response.data.data
      };
    }

    return {
      success: false,
      message: response.data.message || 'Transaksi tidak ditemukan'
    };
  } catch (error) {
    console.error('Tripay checkTransaction error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal mengecek status transaksi'
    };
  }
};

// Verify Callback Signature
exports.verifyCallback = (signature, body) => {
  const calculatedSignature = generateSignature(body);
  return signature === calculatedSignature;
};

// Validate Transaction
exports.validateTransaction = async (reference) => {
  return await exports.checkTransaction(reference);
};
