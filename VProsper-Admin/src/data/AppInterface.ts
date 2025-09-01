import { ILibraryItem } from "../screens/product-services/add-product-service/pages/course-content/CourseContentFormController";

export interface IPagination {
  perPageRows: number;
  currentPage: number;
  sortBy: string;
  orderBy: string;
  totalPages: number;
  totalItems: number;
}
export interface IItemPagination {
  totalItems: number;
  totalPages: number;
  perPageRows: number;
  currentPage: number;
}

export interface IPaginationApi {
  perPageRows: number;
  currentPage: number;
  totalPages: number;
  totalItems: number;
}

export interface IAdvanceSearch {
  from_date?: string;
  to_date?: string;
  // Trainer Application
  submitted_from_date?: string;
  submitted_to_date?: string;
  status?: number;
  // booking details
  booking_status?: number;
  date_type?: number;
  // Payment transaction
  transaction_type?: string;
  entity_type?: string;
  transaction_status?: number;

  // Session
  show_historical?: boolean;
  trainer_name?: string;
  service_title?: string;

  //payment history
  paymentStatus?: string | number;

  // user
  user_gender?: number;
  user_role?: number;
  user_id?: string;
}
export interface IActiveInactive {
  is_active: string;
  subscription_consent?: string;
}

export interface IGetService {
  category_title: string;
  sub_category_title: string;
  category_options: [];
  poster_image: string;
  category_desc: string;
  id: number;
  title: string;
  avatar: string;
  amount: number;
  status: string;
  duration: string;
  isClicked: boolean;
  Last_Modified_Date: Date;
}
export interface ISearch {
  enterpriseSearch?: string;
  advanceSearch?: IAdvanceSearch;
  deleteAll?: boolean;
}

export interface ILibraryFolderPayload {
  id: number;
  parent_directory_id: number;
  directory_name: string;
  description: string;
  duration: number;
  is_premium: string;
  is_public: string;
  is_active: string;
  status: number;
  course_price?: number;
  course_discounted_price?: number;
  cover_image_path: string;
  is_course_specific: string;
}
export interface ILibraryFilePayload {
  id: number;
  file_type: number;
  title: string;
  description: string;
  duration: number;
  is_premium: string;
  is_public: string;
  is_active: string;
  status: number;
  content_price?: number;
  content_discounted_price?: number;
  content_tags: string[];
  file_path: string;
  is_course_specific: string;
}

export interface IItem {
  id: number;
  type: string;
  title: string;
}

export interface ILibraryItems {
  id: number;
  title: string;
  type: string;
}

export interface IMediaItem {
  content_image_url: string;
}

//----------services------------------------
export interface IUploadImage {
  imagePath: string;
}

export interface IServiceMediaItem {
  media_type?: string;
  media_url?: string;
  media_title?: string;
}

export interface IAddService {
  id?: number;
  service_title?: string;
  service_category_id?: number;
  service_sub_category_id?: number;
  service_for_gender?: string;
  service_age_min_criteria?: number;
  service_age_max_criteria?: number;
  service_desc?: string;
  service_tags?: string[];
  feedback_tags?: string[];
  is_active?: string;
  service_cost?: number;
  service_discounted_price?: number;
  service_duration?: number;
  cancellation_cutoff_time_hours?: number;
  service_days?: string[];
  is_offline?: string;
  service_media?: IServiceMediaItem[];
  is_published?: string;
  publish_date?: Date;
  service_other_notes?: string[];
  service_precautions?: string[];
  service_pros?: string[];
  service_params?: any;
  app_media?: [];
  session_duration?: number;
  is_gender_specific?: string;
  is_peer_to_peer?: string;
  has_incomplete_session?: string;
  free_attempt?: number;
}

//----------ImageMedia------------------------
export interface IMediaItemImage {
  media_type?: string;
  media_url?: string;
  media_title?: string;
}

// ------DDL ----------
export interface IDDL {
  data_value: number;
  display_value: string;
}

export interface ILibraryItemData {
  library_content: ILibraryItem[] | null;
  library_directory: ILibraryItem[] | null;
}
