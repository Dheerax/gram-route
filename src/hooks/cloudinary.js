import { API_BASE_URL } from '../config/api';

export async function uploadFileToCloudinary(file) {
    // Get signature from our backend
    try {
        const signResponse = await fetch(`${API_BASE_URL}/api/uploads/sign`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        })

        if (!signResponse.ok) {
            throw new Error(`Signature request failed: ${signResponse.status}`);
        }
    
        const signData = await signResponse.json();
        
        const formData = new FormData();
        formData.append('file', file);
        formData.append('signature', signData.data.signature);
        formData.append('api_key', signData.data.apiKey);
        formData.append('timestamp', signData.data.timestamp);
        formData.append('folder', signData.data.folder);
    
        const cloudinaryResponse = await fetch(`https://api.cloudinary.com/v1_1/${signData.data.cloudName}/auto/upload`, {
        method: 'POST',
        body: formData
        });

        if (!cloudinaryResponse.ok) {
            const errorText = await cloudinaryResponse.text();
            throw new Error(`Cloudinary upload failed: ${cloudinaryResponse.status} - ${errorText}`);
        }
    
        const uploadResult = await cloudinaryResponse.json();
    
        return uploadResult;
    } catch (error) {
        console.error('Upload error:', error);
        throw error;
    }
}