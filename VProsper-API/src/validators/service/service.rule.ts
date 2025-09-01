export const addServiceRules = {
  service_title: 'required|minLength:2|maxLength:30',
  service_desc: 'required|minLength:50|maxLength:1000',
  service_cost: 'required',
  // interval_unit_type_id: 'required',
  'service_days.*': 'required|string|maxLength:15',
  service_category_id: 'required',
  service_sub_category_id: 'required',
  is_offline: 'required',
};
