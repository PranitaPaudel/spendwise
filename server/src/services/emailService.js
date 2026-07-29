const nodemailer = require('nodemailer')

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,  // Gmail App Password
  }
})

const sendAnomalyAlert = async (userEmail, userName, transaction, anomaly) => {
  try {
    await transporter.sendMail({
      from:    `SpendWise <${process.env.EMAIL_USER}>`,
      to:      userEmail,
      subject: `⚠️ Unusual spending detected — ${transaction.category_name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <div style="background: #1e293b; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
            <h2 style="margin: 0;">💰 SpendWise Alert</h2>
          </div>
          <div style="background: #fff3cd; padding: 20px; border-left: 4px solid #f59e0b;">
            <h3 style="color: #92400e; margin-top: 0;">Unusual spending detected</h3>
            <p style="color: #78350f;">Hi ${userName}, we noticed an unusual transaction:</p>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 6px 0; color: #666;">Transaction</td><td style="font-weight: bold;">${transaction.title}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Amount</td><td style="font-weight: bold; color: #dc2626;">NPR ${parseFloat(transaction.amount).toLocaleString()}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Category</td><td>${transaction.category_name}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Your average</td><td>NPR ${anomaly.mean.toLocaleString()}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Z-score</td><td>${anomaly.zScore} (threshold: ${anomaly.threshold})</td></tr>
            </table>
            <p style="color: #78350f; margin-bottom: 0;">${anomaly.message}</p>
          </div>
          <div style="background: #f8fafc; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
            <p style="color: #94a3b8; font-size: 12px; margin: 0;">SpendWise — Smart Finance Tracker</p>
          </div>
        </div>
      `
    })
    console.log('Anomaly alert sent to:', userEmail)
  } catch (err) {
    console.error('Email error:', err.message)
  }
}

const sendBudgetAlert = async (userEmail, userName, category, actual, budget) => {
  try {
    const overage    = actual - budget
    const overagePct = Math.round((overage / budget) * 100)
    await transporter.sendMail({
      from:    `SpendWise <${process.env.EMAIL_USER}>`,
      to:      userEmail,
      subject: `🚨 Budget exceeded — ${category}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <div style="background: #1e293b; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
            <h2 style="margin: 0;">💰 SpendWise Alert</h2>
          </div>
          <div style="background: #fee2e2; padding: 20px; border-left: 4px solid #ef4444;">
            <h3 style="color: #991b1b; margin-top: 0;">Budget limit exceeded</h3>
            <p style="color: #7f1d1d;">Hi ${userName}, you have exceeded your budget for <strong>${category}</strong>.</p>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 6px 0; color: #666;">Budget</td><td>NPR ${budget.toLocaleString()}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Spent</td><td style="color: #dc2626; font-weight: bold;">NPR ${actual.toLocaleString()}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Overage</td><td style="color: #dc2626;">NPR ${overage.toLocaleString()} (${overagePct}% over)</td></tr>
            </table>
          </div>
          <div style="background: #f8fafc; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
            <p style="color: #94a3b8; font-size: 12px; margin: 0;">SpendWise — Smart Finance Tracker</p>
          </div>
        </div>
      `
    })
    console.log('Budget alert sent to:', userEmail)
  } catch (err) {
    console.error('Email error:', err.message)
  }
}

const sendMonthlySummary = async (userEmail, userName, summary) => {
  try {
    await transporter.sendMail({
      from:    `SpendWise <${process.env.EMAIL_USER}>`,
      to:      userEmail,
      subject: `📊 Your monthly financial summary — ${summary.month}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <div style="background: #1e293b; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
            <h2 style="margin: 0;">💰 SpendWise Monthly Summary</h2>
            <p style="margin: 4px 0 0; color: #94a3b8;">${summary.month}</p>
          </div>
          <div style="padding: 20px; background: white;">
            <p>Hi ${userName}, here is your financial summary:</p>
            <table style="width: 100%; border-collapse: collapse;">
              <tr style="background: #f1f5f9;">
                <td style="padding: 10px;">Total Income</td>
                <td style="padding: 10px; color: #16a34a; font-weight: bold; text-align: right;">NPR ${summary.totalIncome.toLocaleString()}</td>
              </tr>
              <tr>
                <td style="padding: 10px;">Total Expenses</td>
                <td style="padding: 10px; color: #dc2626; font-weight: bold; text-align: right;">NPR ${summary.totalExpense.toLocaleString()}</td>
              </tr>
              <tr style="background: #f1f5f9;">
                <td style="padding: 10px; font-weight: bold;">Net Balance</td>
                <td style="padding: 10px; font-weight: bold; text-align: right; color: ${summary.balance >= 0 ? '#16a34a' : '#dc2626'};">
                  NPR ${summary.balance.toLocaleString()}
                </td>
              </tr>
            </table>
            ${summary.topCategory ? `
            <p style="margin-top: 16px; color: #64748b;">
              Your highest spending category was <strong>${summary.topCategory}</strong>.
            </p>` : ''}
          </div>
          <div style="background: #f8fafc; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
            <p style="color: #94a3b8; font-size: 12px; margin: 0;">SpendWise — Smart Finance Tracker</p>
          </div>
        </div>
      `
    })
    console.log('Monthly summary sent to:', userEmail)
  } catch (err) {
    console.error('Email error:', err.message)
  }
}

const sendFamilyInvite = async (toEmail, inviterName, familyName, token) => {
  const inviteLink = `http://localhost:5175/join-family?token=${token}`
  try {
    await transporter.sendMail({
      from:    `SpendWise <${process.env.EMAIL_USER}>`,
      to:      toEmail,
      subject: `${inviterName} invited you to join ${familyName} on SpendWise`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <div style="background: #1e293b; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
            <h2 style="margin: 0;">💰 SpendWise</h2>
          </div>
          <div style="padding: 24px; background: white;">
            <h3 style="color: #1e293b;">You've been invited!</h3>
            <p style="color: #64748b;">
              <strong>${inviterName}</strong> has invited you to join the
              <strong>${familyName}</strong> family group on SpendWise.
            </p>
            <p style="color: #64748b;">
              As a family member you can contribute to shared budgets,
              track shared expenses, and manage family finances together.
            </p>
            <a href="${inviteLink}"
               style="display: inline-block; background: #1e293b; color: white;
                      padding: 12px 24px; border-radius: 8px; text-decoration: none;
                      font-weight: bold; margin: 16px 0;">
              Accept Invitation
            </a>
            <p style="color: #94a3b8; font-size: 12px; margin-top: 16px;">
              This link expires in 7 days. If you don't have an account,
              you'll be asked to register first.
            </p>
          </div>
          <div style="background: #f8fafc; padding: 16px; border-radius: 0 0 8px 8px; text-align: center;">
            <p style="color: #94a3b8; font-size: 12px; margin: 0;">
              SpendWise — Smart Finance Tracker
            </p>
          </div>
        </div>
      `
    })
    console.log('Family invite sent to:', toEmail)
  } catch (err) {
    console.error('Family invite email error:', err.message)
  }
}

module.exports = {
  sendAnomalyAlert,
  sendBudgetAlert,
  sendMonthlySummary,
  sendFamilyInvite
}

