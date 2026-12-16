import { v2 as cloudinary } from "cloudinary";

// Provide safe local fallbacks so the app does not crash if envs are missing
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "mock_cloud",
  api_key: process.env.CLOUDINARY_API_KEY || "mock_key",
  api_secret: process.env.CLOUDINARY_API_SECRET || "mock_secret",
  secure: true,
});

export async function uploadImage(fileStr: string): Promise<{ publicId: string; url: string }> {
  // If Cloudinary credentials are missing/mocked, store the data URL or path directly
  // so uploaded images always render accurately instead of returning a broken placeholder URL.
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.CLOUDINARY_CLOUD_NAME === "mock_cloud" ||
    process.env.CLOUDINARY_CLOUD_NAME === "test"
  ) {
    console.log("⚠️ Missing Cloudinary Credentials. Storing media URL/data directly.");
    return {
      publicId: `local_${Date.now()}`,
      url: fileStr,
    };
  }

  try {
    const uploadResponse = await cloudinary.uploader.upload(fileStr, {
      folder: "on_fitness_gallery",
      resource_type: "auto",
    });
    return {
      publicId: uploadResponse.public_id,
      url: uploadResponse.secure_url,
    };
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    throw new Error("Failed to upload image to Cloudinary");
  }
}

export async function deleteImage(publicId: string, isVideo: boolean = false): Promise<void> {
  if (
    !publicId ||
    publicId.startsWith("mock_") ||
    publicId.startsWith("local_") ||
    publicId.startsWith("data_") ||
    publicId.startsWith("default_")
  ) {
    return;
  }

  try {
    const options = isVideo ? { resource_type: "video" } : { resource_type: "image" };
    await cloudinary.uploader.destroy(publicId, options);
  } catch (error) {
    console.error("Cloudinary deletion error:", error);
    throw new Error("Failed to delete image from Cloudinary");
  }
}
