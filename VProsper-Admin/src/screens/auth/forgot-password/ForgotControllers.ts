import * as Yup from 'yup';
import { toastError, toastSuccess } from '../../../utils/AppFunctions';
import { NavigateFunction } from 'react-router-dom';

export interface IEmailIdViewProps {
  emailId: string;
  handleSubmit: (number: string) => void;
}

export interface IResetPassword {
  email: string;
}

export const validationSchemaResetPassword = Yup.object({
  email: Yup.string().required('Username is required!').email('Invalid email format'),
});

export const initialValuesResetPassword = (EmailId: string) => ({
  email: EmailId,
});

export const resetPasswordSend = async (
  values: IResetPassword,
  navigate: NavigateFunction,
  handleSubmit: (number: string) => void
) => {
  const Username = localStorage.getItem('username');
  if (values.email == Username) {
    toastSuccess('Your User Name is correct');
    handleSubmit(values.email);
    // navigate("/otp-verify");
  } else {
    toastError('not valid userName');
  }
};
