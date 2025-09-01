import { Validator } from 'node-input-validator';
import { VALIDATION_FAILD } from '../utils/app-messages';

export const modelValidations = (modelInput: any, modelRules: any, res: any, next: any) => {
  const modelToValidate = new Validator(modelInput, modelRules);
  let isValidModel = true;
  modelToValidate.check().then((matched) => {
    if (matched) {
      next();
    } else {
      var validationMessage = '';
      for (var item in modelToValidate.errors) {
        validationMessage += ' ' + modelToValidate.errors[item].message;
      }
      const data = {
        status: 'error',
        code: 422,
        message: VALIDATION_FAILD + validationMessage,
        data: modelToValidate.errors,
      };
      res.status(422).send(data);
      isValidModel = false;
    }
  });

  return isValidModel;
};
