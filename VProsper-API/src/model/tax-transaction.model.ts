import { INTEGER, STRING, Model, Optional, DECIMAL } from 'sequelize';

import sequelize from '../config/dbContext';
import { TAX_COMPONENT, TAX_TRANSACTION_ENTITY_TYPE } from '../utils/app-enumeration';

interface ITaxTransaction {
  id: number;
  entity_type: TAX_TRANSACTION_ENTITY_TYPE;
  entity_record_id: number;
  tax_component: TAX_COMPONENT;
  tax_rate: number;
  tax_amount: number;
}

interface ITaxTransactionAttributes extends Optional<ITaxTransaction, 'id'> {}

interface ITaxTransactionInstance
  extends Model<ITaxTransaction, ITaxTransactionAttributes>,
    ITaxTransaction {}

const TaxTransaction = sequelize.define<ITaxTransactionInstance>('tax_transactions', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  entity_type: {
    type: STRING,
  },
  entity_record_id: {
    type: INTEGER,
  },
  tax_component: {
    type: STRING,
  },
  tax_rate: {
    type: DECIMAL,
  },
  tax_amount: {
    type: DECIMAL,
  },
});

export default TaxTransaction;
