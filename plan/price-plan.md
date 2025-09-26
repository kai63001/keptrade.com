# Pricing Plans

## Overview
Choose the perfect plan for your trading journey. All plans include core trading journal functionality with different feature sets to match your needs.

---

## Free Plan
**Perfect for getting started with trading journal**

### Pricing
- **Monthly**: $0
- **Yearly**: $0

### Features
- ✅ Basic analytics
- ✅ 15 trades per month
- ✅ 1 playbook
- ✅ 1 portfolio

### Plan Details
- **Plan ID**: `free`
- **Clerk Plan ID**: `free_plan`
- **Tier**: Free
- **Currency**: USD

### Limitations
- Maximum trades: 15 per month
- Maximum playbooks: 1
- Maximum portfolios: 1
- Real-time data: ❌
- Image upload: Not available
- Advanced analytics: ❌
- Priority support: ❌

---

## Starter Plan
**For serious traders who need more features**

### Pricing
- **Monthly**: $5.99
- **Yearly**: $59.99 *(16% discount)*

### Features
- ✅ Unlimited trades
- ✅ 5 playbooks
- ✅ 3 portfolios
- ✅ Real-time data
- ✅ Full entry features
- ✅ 500MB image upload
- ✅ Psychology tracking

### Plan Details
- **Plan ID**: `starter`
- **Clerk Plan ID**: `starter_plan`
- **Tier**: Starter
- **Currency**: USD

### Specifications
- Maximum trades: Unlimited
- Maximum playbooks: 5
- Maximum portfolios: 3
- Real-time data: ✅
- Image upload limit: 500MB
- Advanced analytics: ❌
- Priority support: ❌

---

## Pro Plan
**For professional traders with maximum features**

### Pricing
- **Monthly**: $9.99
- **Yearly**: $99.99 *(16% discount)*

### Features
- ✅ Everything in Starter
- ✅ Unlimited playbooks
- ✅ Unlimited portfolios
- ✅ 2GB image upload
- ✅ Advanced analytics
- ✅ Priority support

### Plan Details
- **Plan ID**: `pro`
- **Clerk Plan ID**: `pro_plan`
- **Tier**: Professional
- **Currency**: USD

### Specifications
- Maximum trades: Unlimited
- Maximum playbooks: Unlimited
- Maximum portfolios: Unlimited
- Real-time data: ✅
- Image upload limit: 2GB (2048MB)
- Advanced analytics: ✅
- Priority support: ✅

---

## Plan Comparison

| Feature | Free | Starter | Pro |
|---------|------|---------|-----|
| **Monthly Price** | $0 | $5.99 | $9.99 |
| **Yearly Price** | $0 | $59.99 | $99.99 |
| **Trades per Month** | 15 | Unlimited | Unlimited |
| **Playbooks** | 1 | 5 | Unlimited |
| **Portfolios** | 1 | 3 | Unlimited |
| **Real-time Data** | ❌ | ✅ | ✅ |
| **Image Upload** | ❌ | 500MB | 2GB |
| **Advanced Analytics** | ❌ | ❌ | ✅ |
| **Priority Support** | ❌ | ❌ | ✅ |
| **Psychology Tracking** | ❌ | ✅ | ✅ |

---

## Technical Implementation

### Clerk Integration
Each plan is configured with a corresponding Clerk Plan ID:
- Free: `free_plan`
- Starter: `starter_plan`
- Pro: `pro_plan`

### Metadata Structure
Each plan includes comprehensive metadata for feature gating:
- `tier`: Plan tier level
- `max_trades`: Trade limit (-1 for unlimited)
- `max_playbooks`: Playbook limit (-1 for unlimited)
- `max_portfolios`: Portfolio limit (-1 for unlimited)
- `has_realtime_data`: Real-time data access
- `image_upload_limit_mb`: Image upload limit in MB
- `has_advanced_analytics`: Advanced analytics access
- `priority_support`: Priority support access

### Yearly Discount
All paid plans offer a 16% discount when billed yearly:
- Starter: Save $11.89/year
- Pro: Save $19.89/year