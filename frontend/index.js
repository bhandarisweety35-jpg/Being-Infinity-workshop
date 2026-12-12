var user =[{
    "name" : "John Doe",
    "gender" : "Male",
    "image" : "john.png"
},
{
    "name" : "Jane Doe",
    "gender" : "Female",
    "image" : "jane.png"
}]

var curid = 0;

function toggleUser() {
    curid = 1 - curid;

    var userImage = document.getElementById("user-image");
    var userName = document.getElementById("user-name");
    var userGender = document.getElementById("user-gender");

    userImage.src = user[curid].image;
    userName.innerHTML = user[curid].name;
    userGender.innerHTML = user[curid].gender;
}

function randomUser() {
    void fetch("https://randomuser.me/api/")
    .then(function(res){
        return res.json();
    })
    .then(function(data){
        var userImage = document.getElementById("user-image");
        var userName = document.getElementById("user-name");
        var userGender = document.getElementById("user-gender");

        userImage.src = data.results[0].picture.large;
        userName.innerHTML = data.results[0].name.first + " " + data.results[0].name.last;
        userGender.innerHTML = data.results[0].gender;
    })
    .catch(function(error){
        console.log("Error fetching random user:", error);
    });
}
