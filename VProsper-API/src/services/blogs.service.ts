import { Request } from 'express';
import {
  clientDecryptData,
  getDbFormattedDate,
  getFirstAndLastDayOfMonthUTC,
  getLocalDate,
  resBadRequest,
  resError,
  resNotFound,
  resSuccess,
  resUnauthorizedAccess,
  sanitizeSearchText,
} from '../utils/shared-functions';
import { Op, Sequelize, WhereOptions } from 'sequelize';
import {
  DEFAULT_STATUS_CODE_SUCCESS,
  INTERNAL_SERVER_ERROR,
  MAX_POST_LIMIT_CONFIG,
  MAX_POST_LIMIT_REACHED,
  NOT_FOUND,
  RequireMessage,
  createMessage,
  deleteMessage,
  duplicateMessage,
  failUpdatedMessage,
  notFoundMessage,
  restoredMessage,
  updateMessage,
} from '../utils/app-messages';
import AppMedia, { EntityType } from '../model/app-media.model';
import { jwtTokenRes } from '../helpers/jwt.helper';
import Blogs from '../model/blogs.model';
import HashTags from '../model/hash-tags.model';
import BlogTags from '../model/blog-tags.model';
import UserInformation from '../model/user-information.model';
import AppUser from '../model/app-user.model';
import {
  ENTITY_TYPE_LABEL_FOR_MEDIA,
  STATIC_ROLE,
  SYSTEM_CONFIGURATION_KEYS,
} from '../utils/app-enumeration';
import BlogReview from '../model/blog-review.model';
import { getSystemConfigurationValueByKey } from './system-configurations.service';
import { moveFilesToEntityTypeDirectory } from '../helpers/upload-file.helper';
import { moveFilesToAwsEntityTypeDirectory } from '../helpers/aws-s3-file-upload.helper';

export const maxMonthlyPostLimitCheck = async (
  appUserId: number,
  roleId: number,
  maxLimit: number
) => {
  if (roleId !== STATIC_ROLE.SuperAdmin) {
    const { firstDay, lastDay } = getFirstAndLastDayOfMonthUTC();

    const postWhere: WhereOptions = [
      {
        publish_date: { [Op.gte]: firstDay },
      },
      { publish_date: { [Op.lte]: lastDay } },
      { created_by: appUserId },
      { published: '1' },
    ];
    const existingBlog = await Blogs.count({
      where: postWhere,
    });
    if (existingBlog >= maxLimit) return false;
    return true;
  }
  return true;
};

export const createBlog = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes && tokenRes.role_id === STATIC_ROLE.Customer) return resUnauthorizedAccess();

    const {
      blog_title,
      blog_meta_title,
      blog_content,
      slug,
      published,
      publish_date,
      expiry_date,
      blog_categories,
      post_anonymously,
      blogs_media,
      cover_image,
      hash_tags,
    } = req.body;

    const existingBlog = await Blogs.findOne({
      where: {
        blog_title: blog_title,
        deleted: '0',
      },
    });

    if (existingBlog) {
      return resError({
        message: duplicateMessage('Blog'),
      });
    }

    if (published === '1') {
      const maxPostLimit = await getSystemConfigurationValueByKey(
        SYSTEM_CONFIGURATION_KEYS.TrainerMonthlyPostLimit
      );

      if (!(maxPostLimit && maxPostLimit.dataValues)) {
        return resNotFound({
          message: notFoundMessage(MAX_POST_LIMIT_CONFIG),
        });
      }
      const resPostLimit = await maxMonthlyPostLimitCheck(
        tokenRes.id,
        tokenRes.role_id,
        parseInt(maxPostLimit?.dataValues?.config_value)
      );

      if (!resPostLimit) {
        return resError({
          message: MAX_POST_LIMIT_REACHED,
        });
      }
    }

    const createBlog = await Blogs.create({
      blog_title: blog_title || '',
      blog_meta_title: blog_meta_title || '',
      blog_content: blog_content,
      slug: slug,
      published: published || '',
      publish_date: publish_date || '',
      expiry_date: expiry_date,
      blog_categories: blog_categories || [],
      post_anonymously: post_anonymously,
      cover_image: cover_image || '',
      created_date: getLocalDate(),
      created_by: tokenRes.id,
    });

    if (cover_image) {
      const newCoverImageUrl = await moveFilesToAwsEntityTypeDirectory(
        ENTITY_TYPE_LABEL_FOR_MEDIA.Blogs,
        createBlog.dataValues.id,
        cover_image
      );

      await Blogs.update(
        {
          cover_image: newCoverImageUrl,
        },
        {
          where: {
            id: createBlog.dataValues.id,
          },
        }
      );
    }

    const appMediaData = await Promise.all(
      blogs_media.map(async (media: any) => {
        const newMediaUrl = await moveFilesToAwsEntityTypeDirectory(
          ENTITY_TYPE_LABEL_FOR_MEDIA.Blogs,
          createBlog.dataValues.id,
          media.media_url
        );

        return {
          entity_type: EntityType.Blogs,
          entity_record_id: createBlog.dataValues.id,
          media_type: media.media_type || '',
          media_url: newMediaUrl || '',
          media_title: media.media_title || '',
          media_description: media.media_description || '',
          created_date: getLocalDate(),
        };
      })
    );

    const createdAppMedia = await AppMedia.bulkCreate(appMediaData);

    // Create separate entries for each hashtag and associate them with the blog
    const blogTagEntries = await Promise.all(
      hash_tags.map(async (tag: string) => {
        // Find or create the HashTag record
        const [hashTag] = await HashTags.findOrCreate({
          where: { tag_title: tag },
          defaults: {
            tag_title: tag,
            meta_title: tag,
            created_by: tokenRes.id,
            created_date: getLocalDate(),
          },
        });

        // Create a BlogTags record associating the blog and the hash tag
        return await BlogTags.create({
          blog_id: createBlog.dataValues.id,
          hash_tag_id: hashTag.dataValues.id,
          created_by: tokenRes.id,
          created_date: getLocalDate(),
        });
      })
    );

    return resSuccess({
      message: createMessage('Blog'),
      data: { ...createBlog.dataValues, appMedia: createdAppMedia, blogTags: blogTagEntries },
    });
  } catch (error) {
    throw error;
  }
};

export const getAllBlogs = async (req: any, feed: boolean = false, onlyMyBlog: boolean = false) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    let { perPageRows, currentPage, is_active, orderBy, sortBy } = req.query;
    const { query, sd, ad, t, cid } = req.query;
    let trainerId;

    if (feed && !t) {
      return resBadRequest();
    }

    if (t) {
      trainerId = await clientDecryptData(t, req.headers?.['x-cck']);

      if (trainerId.code !== DEFAULT_STATUS_CODE_SUCCESS) {
        return trainerId;
      }
    }

    if (!perPageRows) perPageRows = '10';
    if (!currentPage) currentPage = '1';
    if (!is_active) is_active = <any>['1', '0'];
    let data = {
      currentPage: Number(currentPage),
      perPageRows: Number(perPageRows),
      totalPages: 0,
      totalItems: 0,
      orderBy: orderBy ? orderBy : 'DESC',
      sortBy: sortBy ? sortBy : 'id',
    };

    const whereClause = [
      !(tokenRes?.role_id === STATIC_ROLE.SuperAdmin || onlyMyBlog)
        ? {
            expiry_date: {
              [Op.or]: [{ [Op.gte]: new Date(getLocalDate().setHours(0, 0, 0, 0)) }, null],
            },
          }
        : {},
      tokenRes?.role_id === STATIC_ROLE.SuperAdmin
        ? sd && sd.toLowerCase() === 'true'
          ? {}
          : { deleted: '0' }
        : onlyMyBlog
        ? {
            deleted: '0',
            created_by: tokenRes.id,
          }
        : {
            deleted: {
              [Op.eq]: '0',
            },
            published: '1',
            publish_date: { [Op.lte]: getDbFormattedDate() + 'T23:59:59' },
          },
      query
        ? {
            [Op.or]: [
              { blog_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
              { blog_meta_title: { [Op.iLike]: '%' + sanitizeSearchText(query) + '%' } },
            ],
          }
        : {},

      trainerId ? { created_by: trainerId.data, post_anonymously: '0' } : {},
      cid
        ? {
            id: {
              [Op.in]: [
                Sequelize.literal(
                  `(SELECT id FROM blogs WHERE CAST(blog_categories AS JSONB) @> '[${cid}]')`
                ),
              ],
            },
          }
        : {},
    ];

    const totalItems = await (<any>Blogs.count(<any>{
      where: whereClause,
    }));

    data.totalItems = Number(totalItems);

    const blogs = await Blogs.findAll({
      include:
        ad && ad.toLowerCase() == 'true'
          ? [
              {
                model: AppUser,
                as: 'CB',
                attributes: [],
                include: [
                  {
                    model: UserInformation,
                    attributes: [],
                  },
                  {
                    required: false,
                    model: AppMedia,
                    as: 'pp',
                    attributes: [],
                    where: {
                      entity_type: EntityType.Profile,
                      deleted: '0',
                    },
                  },
                ],
              },
              {
                model: AppUser,
                as: 'MB',
                attributes: [],
                include: [
                  {
                    model: UserInformation,
                    attributes: [],
                  },
                ],
              },
            ]
          : [
              {
                model: AppUser,
                as: 'CB',
                attributes: [],
                include: [
                  {
                    model: UserInformation,
                    attributes: [],
                  },
                ],
              },
              {
                model: AppUser,
                as: 'MB',
                attributes: [],
                include: [
                  {
                    model: UserInformation,
                    attributes: [],
                  },
                ],
              },
            ],
      subQuery: false,
      attributes:
        ad && ad.toLowerCase() == 'true'
          ? [
              'id',
              'blog_title',
              'blog_meta_title',
              'blog_content',
              'slug',
              'published',
              'publish_date',
              'expiry_date',
              [
                Sequelize.literal(
                  `(select STRING_AGG(category_title,', ') from public.blog_category where id in (select json_array_elements_text(b.blog_categories)::int from blogs b where b.id = "blogs"."id"))`
                ),
                'blog_categories',
              ],
              [
                Sequelize.literal(
                  `(select 
                      json_agg(json_build_object('media_type', media_type, 'media_url', media_url, 'media_title', media_title)) 
                    from	
                    (
                      select 'i' as media_type, blg.cover_image as media_url, null as media_title from blogs blg where blg.id = "blogs"."id" 
                  
                      union all
                  
                    select 
                      media_type, media_url, media_title
                    from 
                      public.app_media 
                    where 	
                      entity_record_id="blogs"."id" 
                      AND entity_type= ${EntityType.Blogs}
                    ) B)`
                ),
                'app_media',
              ],
              'post_anonymously',
              'cover_image',
              [Sequelize.literal(`"blogs"."created_by"`), 'created_by_user'],
              'created_date',
              'modified_date',
              [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
              [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
              [
                Sequelize.literal(
                  `(select STRING_AGG(tag_title,', ') from public.hash_tags where id in (select distinct bt.hash_tag_id from blog_tags bt where bt.blog_id = blogs.id))`
                ),
                'blog_tags',
              ],
              [
                Sequelize.literal(
                  `(SELECT coalesce(liked,'0') FROM public.blog_review where user_id = ${
                    tokenRes.id ? tokenRes.id : null
                  } and blog_id = blogs.id limit 1)`
                ),
                'blog_liked',
              ],
              [
                Sequelize.literal(
                  `(SELECT count(1) FROM public.blog_review where blog_id = blogs.id and liked = '1')`
                ),
                'total_reviews',
              ],
              [Sequelize.literal(`"CB->pp"."media_url"`), 'profile_url'],
            ]
          : [
              'id',
              'blog_title',
              'blog_meta_title',
              'published',
              'publish_date',
              'expiry_date',
              [
                Sequelize.literal(
                  `(select STRING_AGG(category_title,', ') from public.blog_category where id in (select json_array_elements_text(b.blog_categories)::int from blogs b where b.id = "blogs"."id"))`
                ),
                'blog_categories',
              ],
              'created_date',
              'modified_date',
              'deleted',
              [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
              [Sequelize.literal(`"MB->user_information"."full_name"`), 'modified_by'],
              [
                Sequelize.literal(
                  `(SELECT count(1) FROM public.blog_review where blog_id = blogs.id and liked = '1')`
                ),
                'total_reviews',
              ],
            ],

      limit: perPageRows * 1,
      offset: (currentPage - 1) * perPageRows,
      order: [[Sequelize.literal(data.sortBy), data.orderBy]],
      where: whereClause,
    });

    data.totalPages = Math.ceil(data.totalItems / Number(perPageRows));

    return resSuccess({
      data: { pagination: data, item: blogs },
    });
  } catch (e) {
    throw e;
  }
};
export const getBlogById = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const BlogId = req.params.id;

    if (!BlogId) {
      return resError({
        message: RequireMessage('Blog Id'),
      });
    }

    const findBlog = await Blogs.findOne({
      include: [
        {
          model: BlogTags,
          attributes: ['id'],
          include: [
            {
              model: HashTags,
              attributes: ['tag_title'],
            },
          ],
        },
        {
          model: AppUser,
          as: 'CB',
          attributes: [],
          include: [
            {
              model: UserInformation,
              attributes: [],
            },
            {
              required: false,
              model: AppMedia,
              as: 'pp',
              attributes: [],
              where: {
                entity_type: EntityType.Profile,
                deleted: '0',
              },
            },
          ],
        },
      ],
      attributes: [
        'id',
        'blog_title',
        'blog_meta_title',
        'blog_content',
        'slug',
        'published',
        'publish_date',
        'expiry_date',
        [
          Sequelize.literal(
            `(select json_agg(row_to_json(blg)) from (select id, category_title from public.blog_category where id in (select json_array_elements_text(b.blog_categories)::int from blogs b where b.id = "blogs"."id")) blg)`
          ),
          'blog_categories',
        ],
        'post_anonymously',
        'cover_image',
        [Sequelize.literal(`"blogs"."created_by"`), 'created_by_user'],
        [Sequelize.literal(`"CB->user_information"."full_name"`), 'created_by'],
        'created_date',
        'modified_date',
        [
          Sequelize.literal(
            `(select 
                json_agg(json_build_object(
                  'media_type', media_type, 
                  'media_url', media_url, 
                  'media_title', media_title,
                  'entity_type', entity_type,
                  'entity_record_id', entity_record_id,
                  'media_description', media_description
                )) 
              from	
              (
                select 
                  'i' as media_type, 
                  blg.cover_image as media_url, 
                  null as media_title,
                  ${EntityType.Blogs} as entity_type,
                  blg.id as entity_record_id,
                  null as media_description
                  from blogs blg where blg.id = "blogs"."id" AND ${
                    tokenRes?.role_id !== STATIC_ROLE.SuperAdmin
                  }
                union all
            
              select 
                media_type, media_url, media_title, entity_type, entity_record_id, media_description
              from 
                public.app_media 
              where 	
                entity_record_id=${BlogId} 
                AND entity_type= ${EntityType.Blogs}
              ) B)`
          ),
          'app_media',
        ],
        [
          Sequelize.literal(
            tokenRes.id
              ? `(SELECT coalesce(liked,'0') FROM public.blog_review where user_id = ${tokenRes.id} and blog_id = ${BlogId} limit 1)`
              : '0'
          ),
          'blog_liked',
        ],
        [
          Sequelize.literal(
            `(SELECT count(1) FROM public.blog_review where blog_id = ${BlogId} and liked = '1')`
          ),
          'total_reviews',
        ],
        [Sequelize.literal(`"CB->pp"."media_url"`), 'profile_url'],
      ],
      where: {
        id: BlogId,
        deleted: {
          [Op.eq]: '0',
        },
      },
    });

    if (!findBlog) {
      return resError({
        message: NOT_FOUND,
      });
    }

    const modifiedBlog = findBlog.toJSON();
    if (modifiedBlog.blog_tags && Array.isArray(modifiedBlog.blog_tags)) {
      modifiedBlog.blog_tags = modifiedBlog.blog_tags.map((tag) => tag.hash_tag.tag_title);
    }

    return resSuccess({
      data: modifiedBlog,
    });
  } catch (e) {
    throw e;
  }
};

export const updateBlog = async (req: Request) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);

    if (tokenRes && tokenRes.role_id === STATIC_ROLE.Customer) return resUnauthorizedAccess();

    const BlogId = req.params.id; // Assuming the Blog ID is passed as a parameter in the request URL

    const {
      blog_title,
      blog_meta_title,
      blog_content,
      slug,
      published,
      publish_date,
      expiry_date,
      blog_categories,
      post_anonymously,
      cover_image,
      hash_tags,
    } = req.body;

    // Check if the Blog exists
    const existingBlog = await Blogs.findByPk(BlogId);

    if (!existingBlog) {
      return resError({
        message: notFoundMessage('Blog'),
      });
    }

    if (published === '1' && existingBlog.dataValues.published === '0') {
      const maxPostLimit = await getSystemConfigurationValueByKey(
        SYSTEM_CONFIGURATION_KEYS.TrainerMonthlyPostLimit
      );

      if (!(maxPostLimit && maxPostLimit.dataValues)) {
        return resNotFound({
          message: notFoundMessage(MAX_POST_LIMIT_CONFIG),
        });
      }
      const resPostLimit = await maxMonthlyPostLimitCheck(tokenRes.id, tokenRes.role_id, 2);

      if (!resPostLimit) {
        return resError({
          message: MAX_POST_LIMIT_REACHED,
        });
      }
    }

    // Update the Blog properties
    const [rowsaffected] = await Blogs.update(
      {
        blog_title: blog_title || existingBlog.blog_title,
        blog_meta_title: blog_meta_title || existingBlog.blog_meta_title,
        blog_content: blog_content || existingBlog.blog_content,
        slug: slug || existingBlog.slug,
        published: published || existingBlog.published,
        publish_date: publish_date || existingBlog.publish_date,
        expiry_date: expiry_date ? expiry_date : null,
        blog_categories: blog_categories || existingBlog.blog_categories,
        cover_image: cover_image || existingBlog.cover_image,
        post_anonymously: post_anonymously || existingBlog.post_anonymously,
        modified_date: getLocalDate(),
        modified_by: tokenRes.id,
      },
      {
        where: {
          id: BlogId,
        },
      }
    );

    // Update or create the associated media records
    let createdAppMedia: any[] = [];

    if (Array.isArray(req.body.blogs_media) && req.body.blogs_media.length > 0) {
      const appMediaData = req.body.blogs_media.map((media: any) => ({
        entity_type: EntityType.Blogs,
        media_type: media.media_type || '',
        entity_record_id: BlogId,
        media_url: media.media_url || '',
        media_title: media.media_title || '',
        media_description: media.media_description || '',
        created_date: getLocalDate(),
        modified_date: getLocalDate(),
      }));

      // Delete existing media records associated with this Blog
      await AppMedia.destroy({
        where: {
          entity_type: EntityType.Blogs,
          entity_record_id: BlogId,
        },
      });

      // Create new media records
      createdAppMedia = await AppMedia.bulkCreate(appMediaData);
    } else {
      // If Blogs_media is not defined or empty, set createdAppMedia to an empty array
      createdAppMedia = [];
      await AppMedia.destroy({
        where: {
          entity_type: EntityType.Blogs,
          entity_record_id: BlogId,
        },
      });
    }

    // Soft delete existing BlogTags associated with the blog by updating the 'deleted' field to '1'
    const existingTagIds = await HashTags.findAll({
      attributes: ['id'],
      where: {
        tag_title: {
          [Op.in]: hash_tags, // Use hash_tags directly to find matching tags
        },
      },
    });

    // Extract the tag IDs from the result
    const tagIds = existingTagIds.map((tag) => tag.id);

    // Soft delete existing BlogTags associated with the blog by updating the 'deleted' field to '1'
    await BlogTags.update(
      { deleted: '1' },
      {
        where: {
          blog_id: BlogId,
          hash_tag_id: {
            [Op.notIn]: tagIds, // Use the extracted tag IDs
          },
        },
      }
    );

    // Create new BlogTags
    if (Array.isArray(hash_tags) && hash_tags.length > 0) {
      await Promise.all(
        hash_tags.map(async (tag: string) => {
          // Find or create the HashTag record
          const [hashTag] = await HashTags.findOrCreate({
            where: { tag_title: tag },
            defaults: {
              tag_title: tag,
              meta_title: tag,
              created_by: tokenRes.id,
              created_date: getLocalDate(),
              modified_by: tokenRes.id,
              modified_date: getLocalDate(),
            },
          });

          let blogTag = await BlogTags.findOne({
            where: {
              blog_id: BlogId,
              hash_tag_id: hashTag.id,
            },
          });

          if (blogTag) {
            if (blogTag.deleted === '1') {
              await BlogTags.update(
                { deleted: '0' },
                {
                  where: {
                    id: blogTag.id,
                  },
                }
              );
            }
          } else {
            // Create a BlogTags record associating the blog and the hash tag
            await BlogTags.create({
              blog_id: BlogId as unknown as number,
              hash_tag_id: hashTag.id,
              created_by: tokenRes.id,
              created_date: getLocalDate(),
              modified_by: tokenRes.id,
              modified_date: getLocalDate(),
            });
          }
        })
      );
    }
    if (rowsaffected === 1) {
      const updatedBlog = await Blogs.findByPk(BlogId);
      return resSuccess({
        message: updateMessage('Blog'),
        data: { ...updatedBlog?.dataValues, createdAppMedia },
      });
    } else {
      return resError({
        message: failUpdatedMessage('Blog'),
      });
    }
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const deleteBlog = async (req: Request) => {
  try {
    const BlogId = req.params.id; // Assuming the Blog ID is passed as a parameter in the request URL

    // Check if the Blog exists
    const existingBlog = await Blogs.findByPk(BlogId);

    if (!existingBlog) {
      return resError({
        message: notFoundMessage('Blog'),
      });
    }

    // Soft delete the Blog by updating the 'deleted' field to '1'
    await Blogs.update(
      { deleted: existingBlog.deleted === '1' ? '0' : '1' },
      {
        where: {
          id: BlogId,
        },
      }
    );

    // Soft delete associated BlogTags by updating the 'deleted' field to '1'
    await BlogTags.update(
      { deleted: existingBlog.deleted === '1' ? '0' : '1' },
      {
        where: {
          blog_id: BlogId,
        },
      }
    );

    return resSuccess({
      message:
        existingBlog.deleted === '1'
          ? restoredMessage(`Blog [${existingBlog.blog_title}]`)
          : deleteMessage('Blog'),
    });
  } catch (error) {
    return resError({
      message: INTERNAL_SERVER_ERROR,
    });
  }
};

export const getTrainerPostById = async (req: any) => {
  try {
    const TrainerId = await clientDecryptData(req.params.id, req.headers?.['x-cck']);

    if (!TrainerId) {
      return resError({
        message: RequireMessage('Trainer Id'),
      });
    }

    const trainerBlogToBeFetched = await Blogs.findAll({
      where: { created_by: TrainerId, deleted: '0' },
      attributes: ['cover_image'],
    });

    if (!trainerBlogToBeFetched) {
      return resNotFound({ message: NOT_FOUND });
    }

    return resSuccess({
      data: trainerBlogToBeFetched,
    });
  } catch (e) {
    throw e;
  }
};

export const createBlogReview = async (req: any) => {
  try {
    const tokenRes = jwtTokenRes(req.headers.authorization);
    const blogId = req.params.blog_id;

    const blog = await Blogs.findOne({
      where: {
        id: blogId,
        deleted: '0',
      },
    });

    if (!blog) {
      return resNotFound({
        message: notFoundMessage('Blog'),
      });
    }

    const blogReview = await BlogReview.findOne({
      where: {
        blog_id: blogId,
        user_id: tokenRes.id,
      },
    });

    let liked: string = '1';
    if (!blogReview) {
      await BlogReview.create({
        blog_id: blogId,
        user_id: tokenRes.id,
        liked: '1',
        review_date: getLocalDate(),
      });
    } else {
      liked = blogReview.liked === '1' ? '0' : '1';
      await BlogReview.update(
        {
          liked: liked,
          review_date: getLocalDate(),
        },
        {
          where: {
            blog_id: blogId,
            user_id: tokenRes.id,
          },
        }
      );
    }

    return resSuccess({
      message: !blogReview ? createMessage('Blog Review') : updateMessage('Blog Review'),
      data: { liked: liked },
    });
  } catch (error) {
    throw error;
  }
};
