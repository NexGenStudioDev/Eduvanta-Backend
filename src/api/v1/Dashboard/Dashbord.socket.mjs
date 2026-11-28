import DashboardService from './Dashboard.service.mjs';

// This function will handle the logic of fetching the dashboard data
const find_DashBoard_Data = async (socket) => {
  try {
    const stats = await DashboardService.getSummaryStats();

    // Prepare the dashboard data
    const DashBoard_Data = [
      {
        name: 'Total Admission',
        value: stats.admissionCount,
        icon: 'https://cdn4.iconfinder.com/data/icons/people-40/48/student_female-1024.png',
        color: '#FF5733',
      },
      {
        name: 'Total Earnings',
        value: '₹ ' + stats.earnings,
        icon: 'https://www.pngmart.com/files/7/Earnings-PNG-Photos.png',
        color: '#FF5733',
      },
      {
        name: 'Total Courses',
        value: stats.courseCount,
        icon: 'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fvectorified.com%2Fimages%2Fcourse-icon-34.png&f=1&nofb=1&ipt=5a1a58c96785649547fa817186e12b6e74dfb324618c0b02cdecb2a158175058',
        color: '#FF5733',
      },
      {
        name: 'Total Album',
        value: stats.albumCount,
        icon: 'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fcdn-icons-png.flaticon.com%2F512%2F3460%2F3460808.png&f=1&nofb=1&ipt=57a64c43051df770fc4cbc0253ec4f617c0589d6ee131f4f7f219fbb330fdf40',
        color: '#FF5733',
      },
      {
        name: 'Total Image',
        value: stats.imageCount,
        icon: 'http://icons.iconarchive.com/icons/designbolts/free-multimedia/1024/Photo-icon.png',
        color: '#FF5733',
      },
      {
        name: 'Total Contact',
        value: stats.contactCount,
        icon: 'https://icon-library.com/images/contact-app-icon/contact-app-icon-12.jpg',
        color: '#FF5733',
      },
    ];

    // Emit the data back to the client that requested it
    socket.emit('DashBoard_Data', {
      status: true,
      message: 'Data Found',
      DashBoard_Data,
    });
  } catch (error) {
    socket.emit('error', {
      message: error.message || 'Error fetching dashboard data',
    });
  }
};

// Socket event handler
const DashBoard_Socket = (io, socket) => {
  // Listen for the 'Request_DashBoard_Data' event from the client
  socket.on('Request_DashBoard_Data', async () => {
    const role = String(socket.data.user?.role || '').toLowerCase().trim();
    if (!['admin', 'super admin', 'super_admin'].includes(role)) {
      socket.emit('DashBoard_Data_Error', { message: 'Administrator access required.' });
      return;
    }
    await find_DashBoard_Data(socket);
  });
};

export default DashBoard_Socket;
