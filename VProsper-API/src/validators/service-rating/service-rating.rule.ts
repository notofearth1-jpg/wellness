export const addServiceRatingsRule = {
    service_id: 'required',
    booking_id: 'required',
    ratings:'required',
    comment: 'maxLength:1000',
    insights: 'maxLength:1000'
  };