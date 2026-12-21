const images:Record<string,string>={
  "/api/media/9b418218-b324-4872-a5ef-11ee31f60355.png": "/cc-services/1.webp",
  "/api/media/58d9d32f-4bc1-4e60-b9a5-122630b50eb5.png": "/cc-services/2.webp",
  "/api/media/6060c10b-2fca-4f80-83a1-60a9ad66e5b2.png": "/cc-services/3.webp",
  "/api/media/5aee14a3-7acb-45eb-9f4b-f4a57090e514.png": "/cc-services/4.webp",
  "/api/media/31b64140-51e6-4feb-aaf4-7e41ff7a8ea2.png": "/cc-services/5.webp",
  "/api/media/91277d99-89b5-48f4-b435-0c6550e20ee0.png": "/cc-services/6.webp"
};
export const servicePhoto=(src:string)=>images[src]||src;
