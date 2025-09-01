export const addFaqRules = {
  faq_type: 'required',
  is_common_for_service: 'required|maxLength:1',
  question: 'maxLength:500',
  answer: 'maxLength:4000',
};
