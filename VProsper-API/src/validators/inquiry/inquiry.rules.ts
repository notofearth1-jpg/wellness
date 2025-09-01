export const addInquiryRule = {
    first_name: 'required|maxLength:50',
    last_name: 'required|maxLength:50' ,
    contact_email_address: 'required|maxLength:75',
    contact_number: 'maxLength:15',
    message_content: 'required|maxLength:2000',
    inquiry_subject: 'required|maxLength:200',
  };