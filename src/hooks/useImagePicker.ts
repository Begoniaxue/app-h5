import { useState, useCallback } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { generateId } from '../utils';

export const useImagePicker = () => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const takePhoto = useCallback(async () => {
    setLoading(true);
    try {
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        quality: 80,
        allowEditing: true,
      });

      if (photo.path) {
        const savedPath = await saveImage(photo.path);
        setImageUrl(savedPath);
      }
    } catch (error) {
      console.error('Take photo failed:', error);
      throw new Error('拍照失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const pickFromGallery = useCallback(async () => {
    setLoading(true);
    try {
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Photos,
        quality: 80,
        allowEditing: true,
      });

      if (photo.path) {
        const savedPath = await saveImage(photo.path);
        setImageUrl(savedPath);
      }
    } catch (error) {
      console.error('Pick photo failed:', error);
      throw new Error('选择图片失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const saveImage = async (tempPath: string): Promise<string> => {
    const fileName = `receipt_${generateId()}.jpg`;
    const destPath = `receipts/${fileName}`;

    try {
      await Filesystem.mkdir({
        path: 'receipts',
        directory: Directory.Data,
        recursive: true,
      });

      await Filesystem.copy({
        from: tempPath,
        to: destPath,
        toDirectory: Directory.Data,
      });

      return destPath;
    } catch (error) {
      console.error('Save image failed:', error);
      return tempPath;
    }
  };

  const removeImage = useCallback(() => {
    setImageUrl(null);
  }, []);

  const reset = useCallback(() => {
    setImageUrl(null);
  }, []);

  return {
    imageUrl,
    loading,
    takePhoto,
    pickFromGallery,
    removeImage,
    reset,
    setImageUrl,
  };
};
