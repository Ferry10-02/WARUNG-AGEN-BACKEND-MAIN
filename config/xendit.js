const axios = require('axios');
const crypto = require('crypto');

const API_KEY = process.env.XENDIT_API_KEY || '';
const BASE_URL = 'https://api.xendit.co';

// Xendit HTTP Client
const xenditClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Basic ${Buffer.from(API_KEY + ':').toString('base64')}`
  }
});

/**
 * Create Disbursement (Transfer ke Bank Account)
 * @param {Object} params - Disbursement parameters
 * @returns {Promise<Object>}
 */
exports.createDisbursement = async ({
  external_id,
  bank_code,
  account_number,
  amount,
  description,
  recipient_name,
  email_to,
  phone_number
}) => {
  try {
    const data = {
      external_id: external_id,
      bank_code: bank_code,
      account_number: account_number,
      amount: amount,
      description: description || 'Penarikan Dana',
      recipient_name: recipient_name || 'User',
      email_to: email_to || '',
      phone_number: phone_number || ''
    };

    const response = await xenditClient.post('/disbursements', data);

    return {
      success: true,
      disbursement_id: response.data.id,
      external_id: response.data.external_id,
      user_id: response.data.user_id,
      amount: response.data.amount,
      bank_code: response.data.bank_code,
      account_number: response.data.account_number,
      recipient_name: response.data.recipient_name,
      disbursement_description: response.data.disbursement_description,
      status: response.data.status,
      created: response.data.created,
      updated: response.data.updated,
      fee: response.data.fee || 0
    };
  } catch (error) {
    console.error('Xendit createDisbursement error:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.error_code || 'Gagal membuat disbursement',
      error: error.response?.data || error.message
    };
  }
};

/**
 * Get Disbursement Status
 * @param {string} disbursement_id
 * @returns {Promise<Object>}
 */
exports.getDisbursement = async (disbursement_id) => {
  try {
    const response = await xenditClient.get(`/disbursements/${disbursement_id}`);

    return {
      success: true,
      data: {
        id: response.data.id,
        external_id: response.data.external_id,
        amount: response.data.amount,
        bank_code: response.data.bank_code,
        account_number: response.data.account_number,
        recipient_name: response.data.recipient_name,
        status: response.data.status,
        failure_code: response.data.failure_code || null,
        created: response.data.created,
        updated: response.data.updated,
        fee: response.data.fee || 0
      }
    };
  } catch (error) {
    console.error('Xendit getDisbursement error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal mengambil data disbursement',
      error: error.response?.data || error.message
    };
  }
};

/**
 * Get Disbursement by External ID
 * @param {string} external_id
 * @returns {Promise<Object>}
 */
exports.getDisbursementByExternalId = async (external_id) => {
  try {
    const response = await xenditClient.get('/disbursements', {
      params: {
        external_id: external_id
      }
    });

    if (response.data && response.data.length > 0) {
      const data = response.data[0];
      return {
        success: true,
        data: {
          id: data.id,
          external_id: data.external_id,
          amount: data.amount,
          bank_code: data.bank_code,
          account_number: data.account_number,
          recipient_name: data.recipient_name,
          status: data.status,
          failure_code: data.failure_code || null,
          created: data.created,
          updated: data.updated,
          fee: data.fee || 0
        }
      };
    }

    return {
      success: false,
      message: 'Disbursement tidak ditemukan'
    };
  } catch (error) {
    console.error('Xendit getDisbursementByExternalId error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal mengambil data disbursement',
      error: error.response?.data || error.message
    };
  }
};

/**
 * List Bank Codes untuk Disbursement
 * @returns {Promise<Array>}
 */
exports.getBankCodes = async () => {
  try {
    const response = await xenditClient.get('/bank_codes');

    return {
      success: true,
      data: response.data.map(bank => ({
        code: bank.code,
        name: bank.name,
        is_disabled: bank.is_disabled,
        can_disburse: bank.can_disburse,
        can_name_check: bank.can_name_check,
        supported_currencies: bank.supported_currencies || ['IDR']
      }))
    };
  } catch (error) {
    console.error('Xendit getBankCodes error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal mengambil daftar bank',
      error: error.response?.data || error.message
    };
  }
};

/**
 * Bank Account Verification (untuk mengecek nama rekening)
 * @param {Object} params
 * @returns {Promise<Object>}
 */
exports.verifyBankAccount = async ({ bank_code, account_number }) => {
  try {
    const response = await xenditClient.get('/account_verifications', {
      params: {
        bank_code: bank_code,
        account_number: account_number
      }
    });

    if (response.data && response.data.length > 0) {
      const data = response.data[0];
      return {
        success: true,
        account_holder_name: data.account_holder_name,
        bank_code: data.bank_code,
        account_number: data.account_number,
        verification_status: data.verification_status,
        is_verified: data.verification_status === 'VERIFIED'
      };
    }

    return {
      success: false,
      message: 'Verifikasi rekening gagal'
    };
  } catch (error) {
    console.error('Xendit verifyBankAccount error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal verifikasi rekening',
      error: error.response?.data || error.message
    };
  }
};

/**
 * Create Balance (Top Up Balance untuk Testing)
 * @param {Object} params
 * @returns {Promise<Object>}
 */
exports.createBalance = async ({ reference_id, amount, currency = 'IDR' }) => {
  try {
    const data = {
      reference_id: reference_id,
      currency: currency,
      amount: amount,
      description: 'Top Up Balance'
    };

    const response = await xenditClient.post('/balance_requests', data);

    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Xendit createBalance error:', error.response?.data || error.message);
    return {
      success: false,
      message: 'Gagal membuat balance request',
      error: error.response?.data || error.message
    };
  }
};

/**
 * Webhook Verification
 * @param {string} xSignatureToken
 * @param {string} body
 * @returns {boolean}
 */
exports.verifyWebhook = (xSignatureToken, body) => {
  try {
    const bodyString = typeof body === 'string' ? body : JSON.stringify(body);
    const computedSignature = crypto
      .createHmac('sha256', API_KEY)
      .update(bodyString)
      .digest('hex');

    return xSignatureToken === computedSignature;
  } catch (error) {
    console.error('Xendit webhook verification error:', error);
    return false;
  }
};

module.exports = exports;
