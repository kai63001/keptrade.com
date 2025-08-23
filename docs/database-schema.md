# KepTrade Database Schema Design

## Overview

This document outlines the database schema for KepTrade, a comprehensive trading journal and portfolio management platform. The schema is designed to support multi-portfolio trading, detailed trade tracking, risk management, analytics, and user authentication.

## Database Technology

**Recommended**: PostgreSQL with Prisma ORM
- ACID compliance for financial data integrity
- Strong JSON support for flexible data structures
- Excellent performance for complex queries
- TypeScript integration with Prisma

## Core Entities

### 1. User Management

#### users
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clerk_id VARCHAR(255) UNIQUE NOT NULL, -- Clerk authentication ID
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    profile_image_url TEXT,
    timezone VARCHAR(50) DEFAULT 'UTC',
    currency VARCHAR(3) DEFAULT 'USD',
    date_format VARCHAR(20) DEFAULT 'MM/DD/YYYY',
    theme VARCHAR(20) DEFAULT 'system',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    subscription_tier VARCHAR(20) DEFAULT 'free' -- free, pro, premium
);
```

#### user_preferences
```sql
CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_email BOOLEAN DEFAULT TRUE,
    notification_push BOOLEAN DEFAULT TRUE,
    risk_alerts BOOLEAN DEFAULT TRUE,
    performance_reports BOOLEAN DEFAULT TRUE,
    trade_confirmations BOOLEAN DEFAULT TRUE,
    auto_sync_enabled BOOLEAN DEFAULT FALSE,
    default_risk_per_trade DECIMAL(5,2) DEFAULT 2.00, -- Percentage
    preferred_chart_timeframe VARCHAR(10) DEFAULT '1D',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 2. Portfolio Management

#### portfolios
```sql
CREATE TABLE portfolios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    broker VARCHAR(100),
    account_number VARCHAR(100),
    account_type VARCHAR(50) DEFAULT 'live', -- live, demo, paper
    base_currency VARCHAR(3) DEFAULT 'USD',
    initial_balance DECIMAL(15,2) NOT NULL,
    current_balance DECIMAL(15,2) NOT NULL,
    available_balance DECIMAL(15,2) NOT NULL,
    unrealized_pnl DECIMAL(15,2) DEFAULT 0.00,
    realized_pnl DECIMAL(15,2) DEFAULT 0.00,
    total_pnl DECIMAL(15,2) DEFAULT 0.00,
    total_trades INTEGER DEFAULT 0,
    winning_trades INTEGER DEFAULT 0,
    losing_trades INTEGER DEFAULT 0,
    win_rate DECIMAL(5,2) DEFAULT 0.00,
    max_drawdown DECIMAL(15,2) DEFAULT 0.00,
    max_drawdown_percentage DECIMAL(5,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    is_default BOOLEAN DEFAULT FALSE,
    leverage DECIMAL(10,2) DEFAULT 1.00,
    margin_requirement DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_portfolio_name UNIQUE(user_id, name),
    CONSTRAINT positive_initial_balance CHECK (initial_balance > 0)
);
```

#### portfolio_snapshots
```sql
CREATE TABLE portfolio_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    snapshot_date DATE NOT NULL,
    balance DECIMAL(15,2) NOT NULL,
    equity DECIMAL(15,2) NOT NULL,
    unrealized_pnl DECIMAL(15,2) DEFAULT 0.00,
    realized_pnl DECIMAL(15,2) DEFAULT 0.00,
    daily_pnl DECIMAL(15,2) DEFAULT 0.00,
    daily_pnl_percentage DECIMAL(5,2) DEFAULT 0.00,
    number_of_trades INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_portfolio_snapshot_date UNIQUE(portfolio_id, snapshot_date)
);
```

### 3. Trading Instruments

#### instruments
```sql
CREATE TABLE instruments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol VARCHAR(50) NOT NULL,
    name VARCHAR(255),
    instrument_type VARCHAR(50) NOT NULL, -- stock, forex, crypto, commodity, index, option, future
    exchange VARCHAR(100),
    base_currency VARCHAR(3),
    quote_currency VARCHAR(3),
    tick_size DECIMAL(10,8),
    min_trade_size DECIMAL(15,8),
    max_trade_size DECIMAL(15,8),
    margin_requirement DECIMAL(5,2),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_symbol_exchange UNIQUE(symbol, exchange)
);
```

### 4. Trade Management

#### trades
```sql
CREATE TABLE trades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    instrument_id UUID NOT NULL REFERENCES instruments(id),
    trade_direction VARCHAR(10) NOT NULL, -- long, short
    status VARCHAR(20) DEFAULT 'open', -- open, closed, cancelled, pending
    entry_strategy TEXT,
    exit_strategy TEXT,
    notes TEXT,
    confidence_level INTEGER CHECK (confidence_level >= 0 AND confidence_level <= 100),
    risk_reward_ratio DECIMAL(5,2),
    max_risk_amount DECIMAL(15,2),
    max_risk_percentage DECIMAL(5,2),
    commission_paid DECIMAL(10,2) DEFAULT 0.00,
    swap_fees DECIMAL(10,2) DEFAULT 0.00,
    total_fees DECIMAL(10,2) DEFAULT 0.00,
    realized_pnl DECIMAL(15,2) DEFAULT 0.00,
    unrealized_pnl DECIMAL(15,2) DEFAULT 0.00,
    total_pnl DECIMAL(15,2) DEFAULT 0.00,
    pnl_percentage DECIMAL(8,4) DEFAULT 0.00,
    hold_time_minutes INTEGER DEFAULT 0,
    tags TEXT[], -- Array of tags for categorization
    market_conditions VARCHAR(50), -- bullish, bearish, sideways, volatile
    timeframe VARCHAR(10), -- 1m, 5m, 15m, 1h, 4h, 1d, 1w
    opened_at TIMESTAMP WITH TIME ZONE,
    closed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### trade_entries
```sql
CREATE TABLE trade_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    entry_type VARCHAR(20) DEFAULT 'market', -- market, limit, stop, stop_limit
    quantity DECIMAL(15,8) NOT NULL,
    price DECIMAL(15,8) NOT NULL,
    executed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    order_id VARCHAR(255), -- Broker order ID
    commission DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT positive_quantity CHECK (quantity > 0),
    CONSTRAINT positive_price CHECK (price > 0)
);
```

#### trade_exits
```sql
CREATE TABLE trade_exits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    exit_type VARCHAR(20) NOT NULL, -- target, stop_loss, manual, trailing_stop
    exit_reason VARCHAR(50), -- target_hit, stop_hit, manual_close, time_exit, news_event
    quantity DECIMAL(15,8) NOT NULL,
    price DECIMAL(15,8) NOT NULL,
    executed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    order_id VARCHAR(255), -- Broker order ID
    commission DECIMAL(10,2) DEFAULT 0.00,
    pnl DECIMAL(15,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT positive_quantity CHECK (quantity > 0),
    CONSTRAINT positive_price CHECK (price > 0)
);
```

#### stop_losses
```sql
CREATE TABLE stop_losses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    stop_type VARCHAR(20) DEFAULT 'fixed', -- fixed, trailing, percentage
    stop_price DECIMAL(15,8) NOT NULL,
    trail_amount DECIMAL(15,8), -- For trailing stops
    trail_percentage DECIMAL(5,2), -- For percentage trailing stops
    is_active BOOLEAN DEFAULT TRUE,
    triggered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT positive_stop_price CHECK (stop_price > 0)
);
```

#### profit_targets
```sql
CREATE TABLE profit_targets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    target_number INTEGER NOT NULL,
    target_price DECIMAL(15,8) NOT NULL,
    quantity_percentage DECIMAL(5,2) NOT NULL, -- Percentage of position to close
    is_hit BOOLEAN DEFAULT FALSE,
    hit_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT positive_target_price CHECK (target_price > 0),
    CONSTRAINT valid_quantity_percentage CHECK (quantity_percentage > 0 AND quantity_percentage <= 100),
    CONSTRAINT unique_trade_target_number UNIQUE(trade_id, target_number)
);
```

### 5. Analysis and Media

#### trade_images
```sql
CREATE TABLE trade_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    mime_type VARCHAR(100),
    description TEXT,
    image_type VARCHAR(50), -- chart, setup, analysis, result
    upload_order INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### trading_strategies
```sql
CREATE TABLE trading_strategies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100), -- scalping, swing, position, arbitrage
    timeframes TEXT[], -- Array of supported timeframes
    instruments TEXT[], -- Array of supported instruments
    win_rate DECIMAL(5,2) DEFAULT 0.00,
    avg_win DECIMAL(15,2) DEFAULT 0.00,
    avg_loss DECIMAL(15,2) DEFAULT 0.00,
    total_trades INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_strategy_name UNIQUE(user_id, name)
);
```

#### trade_strategy_assignments
```sql
CREATE TABLE trade_strategy_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id UUID NOT NULL REFERENCES trades(id) ON DELETE CASCADE,
    strategy_id UUID NOT NULL REFERENCES trading_strategies(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_trade_strategy UNIQUE(trade_id, strategy_id)
);
```

### 6. Analytics and Reporting

#### performance_metrics
```sql
CREATE TABLE performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    metric_date DATE NOT NULL,
    period_type VARCHAR(20) NOT NULL, -- daily, weekly, monthly, yearly
    total_return DECIMAL(15,2) DEFAULT 0.00,
    total_return_percentage DECIMAL(8,4) DEFAULT 0.00,
    sharpe_ratio DECIMAL(8,4),
    sortino_ratio DECIMAL(8,4),
    max_drawdown DECIMAL(15,2) DEFAULT 0.00,
    max_drawdown_percentage DECIMAL(5,2) DEFAULT 0.00,
    volatility DECIMAL(8,4),
    win_rate DECIMAL(5,2) DEFAULT 0.00,
    profit_factor DECIMAL(8,4),
    expectancy DECIMAL(15,2) DEFAULT 0.00,
    total_trades INTEGER DEFAULT 0,
    winning_trades INTEGER DEFAULT 0,
    losing_trades INTEGER DEFAULT 0,
    largest_win DECIMAL(15,2) DEFAULT 0.00,
    largest_loss DECIMAL(15,2) DEFAULT 0.00,
    avg_win DECIMAL(15,2) DEFAULT 0.00,
    avg_loss DECIMAL(15,2) DEFAULT 0.00,
    avg_trade DECIMAL(15,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_portfolio_metric_date_period UNIQUE(portfolio_id, metric_date, period_type)
);
```

#### trading_goals
```sql
CREATE TABLE trading_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    portfolio_id UUID REFERENCES portfolios(id) ON DELETE CASCADE,
    goal_type VARCHAR(50) NOT NULL, -- profit_target, drawdown_limit, win_rate_target, trade_count
    title VARCHAR(255) NOT NULL,
    description TEXT,
    target_value DECIMAL(15,2) NOT NULL,
    current_value DECIMAL(15,2) DEFAULT 0.00,
    target_date DATE,
    is_percentage BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'active', -- active, achieved, failed, paused
    achieved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 7. Risk Management

#### risk_rules
```sql
CREATE TABLE risk_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    rule_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(50) NOT NULL, -- max_daily_loss, max_position_size, max_correlation, etc.
    rule_value DECIMAL(15,2) NOT NULL,
    is_percentage BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    violation_action VARCHAR(50) DEFAULT 'alert', -- alert, block, auto_close
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### risk_violations
```sql
CREATE TABLE risk_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
    rule_id UUID NOT NULL REFERENCES risk_rules(id) ON DELETE CASCADE,
    trade_id UUID REFERENCES trades(id) ON DELETE SET NULL,
    violation_type VARCHAR(50) NOT NULL,
    violation_value DECIMAL(15,2) NOT NULL,
    threshold_value DECIMAL(15,2) NOT NULL,
    action_taken VARCHAR(50),
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 8. System and Audit

#### audit_logs
```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL, -- trade, portfolio, user, etc.
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### system_settings
```sql
CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(255) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    setting_type VARCHAR(50) DEFAULT 'string', -- string, number, boolean, json
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Indexes

```sql
-- User indexes
CREATE INDEX idx_users_clerk_id ON users(clerk_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Portfolio indexes
CREATE INDEX idx_portfolios_user_id ON portfolios(user_id);
CREATE INDEX idx_portfolios_is_active ON portfolios(is_active);
CREATE INDEX idx_portfolio_snapshots_portfolio_date ON portfolio_snapshots(portfolio_id, snapshot_date);

-- Trade indexes
CREATE INDEX idx_trades_portfolio_id ON trades(portfolio_id);
CREATE INDEX idx_trades_instrument_id ON trades(instrument_id);
CREATE INDEX idx_trades_status ON trades(status);
CREATE INDEX idx_trades_opened_at ON trades(opened_at);
CREATE INDEX idx_trades_closed_at ON trades(closed_at);
CREATE INDEX idx_trades_pnl ON trades(total_pnl);

-- Trade entries/exits indexes
CREATE INDEX idx_trade_entries_trade_id ON trade_entries(trade_id);
CREATE INDEX idx_trade_exits_trade_id ON trade_exits(trade_id);
CREATE INDEX idx_trade_entries_executed_at ON trade_entries(executed_at);
CREATE INDEX idx_trade_exits_executed_at ON trade_exits(executed_at);

-- Instrument indexes
CREATE INDEX idx_instruments_symbol ON instruments(symbol);
CREATE INDEX idx_instruments_type ON instruments(instrument_type);
CREATE INDEX idx_instruments_exchange ON instruments(exchange);

-- Performance indexes
CREATE INDEX idx_performance_metrics_portfolio_date ON performance_metrics(portfolio_id, metric_date);
CREATE INDEX idx_performance_metrics_period_type ON performance_metrics(period_type);

-- Risk management indexes
CREATE INDEX idx_risk_rules_portfolio_id ON risk_rules(portfolio_id);
CREATE INDEX idx_risk_violations_portfolio_id ON risk_violations(portfolio_id);
CREATE INDEX idx_risk_violations_created_at ON risk_violations(created_at);

-- Audit indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity_type_id ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
```

## Relationships Summary

```mermaid
erDiagram
    users ||--o{ portfolios : owns
    users ||--o{ user_preferences : has
    users ||--o{ trading_strategies : creates
    users ||--o{ trading_goals : sets
    users ||--o{ audit_logs : generates
    
    portfolios ||--o{ trades : contains
    portfolios ||--o{ portfolio_snapshots : has
    portfolios ||--o{ performance_metrics : tracks
    portfolios ||--o{ risk_rules : enforces
    portfolios ||--o{ risk_violations : triggers
    
    instruments ||--o{ trades : used_in
    
    trades ||--o{ trade_entries : has
    trades ||--o{ trade_exits : has
    trades ||--o{ stop_losses : has
    trades ||--o{ profit_targets : has
    trades ||--o{ trade_images : contains
    trades ||--o{ trade_strategy_assignments : follows
    
    trading_strategies ||--o{ trade_strategy_assignments : assigned_to
    
    risk_rules ||--o{ risk_violations : violated
```

## Data Migration Strategy

### Phase 1: Core Setup
1. User management and authentication
2. Portfolio structure
3. Basic instrument data

### Phase 2: Trading Core
1. Trade tracking system
2. Entry/exit management
3. Stop loss and target system

### Phase 3: Analytics & Risk
1. Performance metrics calculation
2. Risk management rules
3. Audit logging

### Phase 4: Advanced Features
1. Strategy tracking
2. Goal management
3. Advanced analytics

## Security Considerations

1. **Data Encryption**: Sensitive financial data should be encrypted at rest
2. **Access Control**: Row-level security for multi-tenant isolation
3. **Audit Trail**: Comprehensive logging of all financial operations
4. **Backup Strategy**: Regular automated backups with point-in-time recovery
5. **Compliance**: Design supports regulatory requirements for trade record keeping

## Performance Optimization

1. **Partitioning**: Consider partitioning large tables by date (trades, audit_logs)
2. **Materialized Views**: For complex performance calculations
3. **Connection Pooling**: Use connection pooling for high concurrent access
4. **Caching**: Redis for frequently accessed portfolio summaries
5. **Archival**: Archive old trade data to separate tables/storage

## Backup and Recovery

1. **Daily Backups**: Full database backups daily
2. **Transaction Log Backups**: Every 15 minutes for point-in-time recovery
3. **Retention**: Keep backups for 7 years (regulatory compliance)
4. **Testing**: Monthly backup restore testing
5. **Geo-Redundancy**: Cross-region backup storage

This schema provides a robust foundation for a professional trading journal and portfolio management system, with proper normalization, audit trails, and scalability considerations.