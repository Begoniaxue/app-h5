import React, { useState } from 'react';
import { ActionSheet, ImageViewer } from 'antd-mobile';
import { useImagePicker } from '../hooks/useImagePicker';

interface ImageUploaderProps {
  value?: string | null;
  onChange?: (url: string | null) => void;
  maxSize?: number;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ value, onChange }) => {
  const { imageUrl, loading, takePhoto, pickFromGallery, removeImage, setImageUrl } = useImagePicker();
  const [showActions, setShowActions] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);

  const currentUrl = value ?? imageUrl;

  const handleSelect = (source: 'camera' | 'gallery') => {
    setShowActions(false);
    const action = source === 'camera' ? takePhoto() : pickFromGallery();
    action
      .then(() => onChange?.(imageUrl))
      .catch((err) => console.error(err));
  };

  const handleRemove = () => {
    removeImage();
    onChange?.(null);
  };

  return (
    <div className="w-full">
      {currentUrl ? (
        <div className="relative w-24 h-24">
          <img
            src={currentUrl}
            alt="小票"
            className="w-full h-full object-cover rounded-lg cursor-pointer"
            onClick={() => setPreviewVisible(true)}
          />
          <button
            onClick={handleRemove}
            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs flex items-center justify-center"
          >
            ×
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowActions(true)}
          disabled={loading}
          className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-primary-400 hover:text-primary-400 transition-colors"
        >
          <span className="text-2xl mb-1">📷</span>
          <span className="text-xs">添加小票</span>
        </button>
      )}

      <ActionSheet
        visible={showActions}
        actions={[
          { text: '拍照', key: 'camera', onClick: () => handleSelect('camera') },
          { text: '从相册选择', key: 'gallery', onClick: () => handleSelect('gallery') },
        ]}
        cancelText="取消"
        onClose={() => setShowActions(false)}
      />

      {currentUrl && (
        <ImageViewer.Multi
          images={[currentUrl]}
          visible={previewVisible}
          onClose={() => setPreviewVisible(false)}
        />
      )}
    </div>
  );
};
