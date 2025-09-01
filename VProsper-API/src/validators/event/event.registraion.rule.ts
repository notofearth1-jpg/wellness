export const addEventRegistrationRules = {
  event_id: 'required',
  first_name: 'required|maxLength:50',
  last_name: 'required|maxLength:50',
  email_address: 'maxLength:75',
  mobile_number: 'maxLength:15' 
};
