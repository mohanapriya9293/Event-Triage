import { getSession } from './auth';

export async function downloadAuthenticatedFile(url) {
  const session = getSession();
  if (!session?.token) {
    console.error('No valid session found');
    window.location.href = '/login';
    throw new Error('Authentication required');
  }

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${session.token}`
    }
  });

  if (!response.ok) {
    throw new Error('Download failed');
  }

  // Get the filename from Content-Disposition header or use a default name
  const contentDisposition = response.headers.get('content-disposition');
  const filenameMatch = contentDisposition && contentDisposition.match(/filename="(.+)"/);
  const filename = filenameMatch ? filenameMatch[1] : 'download.csv';

  // Create a blob from the response
  const blob = await response.blob();
  const downloadUrl = URL.createObjectURL(blob);
  
  // Create a temporary link and trigger the download
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
}