import { INTEGER, STRING, Model, Optional, DATE } from 'sequelize';
import sequelize from '../config/dbContext';
import AppUser from './app-user.model';

interface IInquiry {
  id: number;
  first_name: string;
  last_name: string;
  contact_email_address: string;
  contact_number: string;
  message_content: string;
  inquiry_subject: string;
  inquiry_date: Date;
  addressed_date: Date | null;
  addressed_by: number | null;
}

interface IInquiryAttributes extends Optional<IInquiry, 'id'> {}

interface InquiryInstance extends Model<IInquiry, IInquiryAttributes>, IInquiry {}

const Inquiry = sequelize.define<InquiryInstance>('inquiries', {
  id: {
    type: INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  first_name: {
    type: STRING,
  },
  last_name: {
    type: STRING,
  },
  contact_email_address: {
    type: STRING,
  },
  contact_number: {
    type: STRING,
  },
  message_content: {
    type: STRING,
  },
  inquiry_subject: {
    type: STRING,
  },
  inquiry_date: {
    type: DATE,
  },
  addressed_date: {
    type: DATE,
  },
  addressed_by: {
    type: INTEGER,
  },
});

Inquiry.belongsTo(AppUser, { foreignKey: 'addressed_by', as: 'AB' });
export default Inquiry;
